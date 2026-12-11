import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction, internalMutation, mutation, query } from "./_generated/server";
import { requireRole } from "./orgs";

const INVITATION_TTL_MS = 72 * 60 * 60 * 1000; // 72 hours

async function sha256Hex(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function generateSecureToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export const sendInvitationEmail = internalAction({
  args: {
    email: v.string(),
    employeeName: v.string(),
    token: v.string(),
    workspaceName: v.string(),
  },
  handler: async (_ctx, args) => {
    const baseUrl =
      process.env.SITE_URL ??
      process.env.NEXT_PUBLIC_APP_URL ??
      "http://localhost:3000";
    const activateUrl = `${baseUrl}/en/invite/${args.token}`;

    const resendKey = process.env.RESEND_API_KEY;
    if (!resendKey) {
      console.warn("[employeeInvitations] RESEND_API_KEY not set; skipping email delivery.");
      return { sent: false };
    }

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL ?? "IndiaPay <noreply@indiapay.app>",
        to: [args.email],
        subject: `Activate your ${args.workspaceName} Employee Self-Service account`,
        html: `<p>Hi ${args.employeeName},</p>
<p>You have been invited to access the <strong>${args.workspaceName}</strong> Employee Self-Service portal on IndiaPay.</p>
<p><a href="${activateUrl}">Click here to activate your account</a> (valid for 72 hours).</p>
<p>After opening the link, sign in with your email (${args.email}) using Email OTP to complete activation.</p>`,
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      console.error(`[employeeInvitations] Resend error: ${res.status} ${body}`);
      return { sent: false };
    }
    return { sent: true };
  },
});

export const createInvitationInternal = internalMutation({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
    email: v.string(),
    employeeName: v.string(),
    createdBy: v.id("users"),
  },
  handler: async (ctx, args) => {
    const token = generateSecureToken();
    const tokenHash = await sha256Hex(token);
    const now = Date.now();

    await ctx.db.insert("employeeInvitations", {
      workspaceId: args.workspaceId,
      employeeId: args.employeeId,
      email: args.email.trim().toLowerCase(),
      tokenHash,
      expiresAt: now + INVITATION_TTL_MS,
      createdAt: now,
      createdBy: args.createdBy,
    });

    await ctx.db.patch(args.employeeId, {
      accountStatus: "INVITATION_SENT",
    });

    const workspace = await ctx.db.get(args.workspaceId);
    await ctx.scheduler.runAfter(0, internal.employeeInvitations.sendInvitationEmail, {
      email: args.email.trim().toLowerCase(),
      employeeName: args.employeeName,
      token,
      workspaceName: workspace?.name ?? "IndiaPay",
    });
  },
});

export const resendInvitation = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const emp = await ctx.db.get(args.employeeId);
    if (!emp || emp.workspaceId !== args.workspaceId) {
      throw new ConvexError("Employee not found in this workspace");
    }
    if (!emp.email) {
      throw new ConvexError("Employee does not have an email address");
    }
    if (emp.accountStatus === "SUSPENDED") {
      throw new ConvexError("Cannot invite a suspended employee. Reactivate access first.");
    }

    const token = generateSecureToken();
    const tokenHash = await sha256Hex(token);
    const now = Date.now();

    await ctx.db.insert("employeeInvitations", {
      workspaceId: args.workspaceId,
      employeeId: emp._id,
      email: emp.email.trim().toLowerCase(),
      tokenHash,
      expiresAt: now + INVITATION_TTL_MS,
      createdAt: now,
      createdBy: userId,
    });

    await ctx.db.patch(emp._id, {
      accountStatus: "INVITATION_SENT",
    });

    const workspace = await ctx.db.get(args.workspaceId);
    await ctx.scheduler.runAfter(0, internal.employeeInvitations.sendInvitationEmail, {
      email: emp.email.trim().toLowerCase(),
      employeeName: `${emp.firstName} ${emp.lastName}`.trim(),
      token,
      workspaceName: workspace?.name ?? "IndiaPay",
    });

    return { ok: true };
  },
});

export const suspendAccess = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const emp = await ctx.db.get(args.employeeId);
    if (!emp || emp.workspaceId !== args.workspaceId) {
      throw new ConvexError("Employee not found in this workspace");
    }

    await ctx.db.patch(emp._id, { accountStatus: "SUSPENDED" });
    return { ok: true };
  },
});

export const reactivateAccess = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const emp = await ctx.db.get(args.employeeId);
    if (!emp || emp.workspaceId !== args.workspaceId) {
      throw new ConvexError("Employee not found in this workspace");
    }

    const nextStatus = emp.userId ? "ACTIVE" : "INVITATION_PENDING";
    await ctx.db.patch(emp._id, { accountStatus: nextStatus });
    return { ok: true, accountStatus: nextStatus };
  },
});

export const activateInvitation = mutation({
  args: {
    token: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");

    const user = await ctx.db.get(userId);
    if (!user?.email) {
      throw new ConvexError("Authenticated user has no verified email");
    }

    const tokenHash = await sha256Hex(args.token);
    const invitation = await ctx.db
      .query("employeeInvitations")
      .withIndex("by_tokenHash", (q) => q.eq("tokenHash", tokenHash))
      .first();

    if (!invitation) {
      throw new ConvexError("Invalid invitation token");
    }
    if (invitation.usedAt) {
      throw new ConvexError("Invitation has already been used");
    }
    if (invitation.expiresAt < Date.now()) {
      await ctx.db.patch(invitation.employeeId, {
        accountStatus: "INVITATION_EXPIRED",
      });
      throw new ConvexError("Invitation has expired");
    }

    if (user.email.trim().toLowerCase() !== invitation.email.trim().toLowerCase()) {
      throw new ConvexError("Email mismatch: sign in with the invited employee email");
    }

    const emp = await ctx.db.get(invitation.employeeId);
    if (!emp || emp.workspaceId !== invitation.workspaceId) {
      throw new ConvexError("Employee record not found");
    }
    if (emp.userId && emp.userId !== userId) {
      throw new ConvexError("Employee is already linked to another user");
    }

    await ctx.db.patch(emp._id, {
      userId,
      accountStatus: "ACTIVE",
    });
    await ctx.db.patch(invitation._id, {
      usedAt: Date.now(),
    });

    const existingMember = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", invitation.workspaceId),
      )
      .unique();

    if (!existingMember) {
      await ctx.db.insert("members", {
        workspaceId: invitation.workspaceId,
        userId,
        role: "employee",
        status: "active",
        createdAt: Date.now(),
      });
    }

    return {
      ok: true,
      workspaceId: invitation.workspaceId,
      employeeId: emp._id,
    };
  },
});


export const sendEmployeeInvitations = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    employeeIds: v.array(v.id("employees")),
    deliveryMethod: v.union(v.literal("email"), v.literal("sms")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    if (args.deliveryMethod === "sms") {
      return {
        sentCount: 0,
        skippedCount: args.employeeIds.length,
        deliveryUnavailable: true,
        message: "SMS provider is not configured. Please use Email Password delivery.",
      };
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const now = Date.now();
    let sentCount = 0;
    let skippedCount = 0;

    for (const empId of args.employeeIds) {
      const emp = await ctx.db.get(empId);
      if (!emp || emp.workspaceId !== args.workspaceId || !emp.email || emp.accountStatus === "SUSPENDED") {
        skippedCount++;
        continue;
      }

      const token = generateSecureToken();
      const tokenHash = await sha256Hex(token);

      await ctx.db.insert("employeeInvitations", {
        workspaceId: args.workspaceId,
        employeeId: emp._id,
        email: emp.email.trim().toLowerCase(),
        tokenHash,
        expiresAt: now + INVITATION_TTL_MS,
        createdAt: now,
        createdBy: userId,
      });

      await ctx.db.patch(emp._id, {
        accountStatus: "SENT",
        lastInvitationSentAt: now,
        username: emp.username ?? emp.employeeIdNumber,
      });

      await ctx.scheduler.runAfter(0, internal.employeeInvitations.sendInvitationEmail, {
        email: emp.email.trim().toLowerCase(),
        employeeName: `${emp.firstName} ${emp.lastName}`.trim(),
        token,
        workspaceName: workspace?.name ?? "IndiaPay",
      });

      sentCount++;
    }

    return { sentCount, skippedCount, deliveryUnavailable: false };
  },
});


export const resolveEmployeeLoginEmail = query({
  args: {
    identifier: v.string(),
  },
  handler: async (ctx, args) => {
    const raw = args.identifier.trim();
    if (!raw) throw new ConvexError("Employee ID or email is required");

    if (raw.includes("@")) {
      return { email: raw.toLowerCase() };
    }

    const employees = await ctx.db.query("employees").collect();
    const match = employees.find(
      (e) =>
        (e.employeeIdNumber && e.employeeIdNumber.toLowerCase() === raw.toLowerCase()) ||
        (e.username && e.username.toLowerCase() === raw.toLowerCase()),
    );

    if (!match || !match.email) {
      throw new ConvexError("Invalid Employee ID or account not provisioned");
    }
    if (match.accountStatus === "SUSPENDED" || match.status === "inactive") {
      throw new ConvexError("Account is suspended or terminated");
    }

    return { email: match.email.trim().toLowerCase() };
  },
});
