import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { audit } from "./auditLog";
import { requireDevSeed } from "./devGuard";
import { requireRole } from "./orgs";
import { requireActiveSession } from "./sessions";

export const listComponents = query({
  args: { workspaceId: v.id("workspaces") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin", "member"]);

    return await ctx.db
      .query("fbpComponents")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
  },
});

export const getMyFbpDeclaration = query({
  args: {
    workspaceId: v.id("workspaces"),
    financialYear: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin", "member"]);

    const emp = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .filter((q) => q.eq(q.field("userId"), userId))
      .first();
    if (!emp) return { employeeId: null, declaration: null };

    const declaration = await ctx.db
      .query("fbpDeclarations")
      .withIndex("by_employee_fy", (q) =>
        q.eq("employeeId", emp._id).eq("financialYear", args.financialYear),
      )
      .first();

    return { employeeId: emp._id, declaration: declaration ?? null };
  },
});

export const upsertComponent = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    code: v.string(),
    name: v.string(),
    maxAnnualLimit: v.number(),
    maxMonthlyLimit: v.number(),
    isActive: v.boolean(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    if (args.maxAnnualLimit < 0 || args.maxMonthlyLimit < 0) {
      throw new ConvexError("Component limits cannot be negative");
    }

    const now = Date.now();
    const existing = await ctx.db
      .query("fbpComponents")
      .withIndex("by_workspace_code", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("code", args.code.trim()),
      )
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        name: args.name.trim(),
        maxAnnualLimit: args.maxAnnualLimit,
        maxMonthlyLimit: args.maxMonthlyLimit,
        isActive: args.isActive,
        updatedAt: now,
      });
      return existing._id;
    }

    return await ctx.db.insert("fbpComponents", {
      workspaceId: args.workspaceId,
      code: args.code.trim(),
      name: args.name.trim(),
      maxAnnualLimit: args.maxAnnualLimit,
      maxMonthlyLimit: args.maxMonthlyLimit,
      isActive: args.isActive,
      createdBy: userId,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const saveDraftFbpDeclaration = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
    financialYear: v.string(),
    items: v.array(
      v.object({
        componentId: v.id("fbpComponents"),
        declaredAmount: v.number(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    const member = await requireRole(ctx, userId, args.workspaceId, ["admin", "member"]);

    const emp = await ctx.db.get(args.employeeId);
    if (!emp || emp.workspaceId !== args.workspaceId) {
      throw new ConvexError("Employee not found in workspace");
    }
    if (member.role !== "admin" && emp.userId !== userId) {
      throw new ConvexError("Forbidden: Cannot modify another employee's FBP declaration");
    }

    const resolvedItems = [];
    let totalDeclared = 0;
    for (const item of args.items) {
      if (item.declaredAmount < 0) {
        throw new ConvexError("Declared amount cannot be negative");
      }
      const comp = await ctx.db.get(item.componentId);
      if (!comp || comp.workspaceId !== args.workspaceId || !comp.isActive) {
        throw new ConvexError("Invalid or inactive FBP component");
      }
      if (item.declaredAmount > comp.maxAnnualLimit) {
        throw new ConvexError(
          `Declared amount for ${comp.name} exceeds annual limit of ${comp.maxAnnualLimit}`,
        );
      }
      totalDeclared += item.declaredAmount;
      resolvedItems.push({
        componentId: comp._id,
        componentCode: comp.code,
        componentName: comp.name,
        declaredAmount: item.declaredAmount,
      });
    }

    const now = Date.now();
    const existing = await ctx.db
      .query("fbpDeclarations")
      .withIndex("by_employee_fy", (q) =>
        q.eq("employeeId", args.employeeId).eq("financialYear", args.financialYear),
      )
      .first();

    if (existing) {
      if (existing.status === "submitted" || existing.status === "approved") {
        throw new ConvexError("Cannot edit a submitted or approved FBP declaration");
      }
      await ctx.db.patch(existing._id, {
        items: resolvedItems,
        totalDeclared,
        status: "draft",
        updatedAt: now,
      });
      await audit(ctx, args.workspaceId, userId, "fbp.declaration.draft_saved", {
        declarationId: existing._id,
        financialYear: args.financialYear,
        totalDeclared,
      });
      return existing._id;
    }

    const id = await ctx.db.insert("fbpDeclarations", {
      workspaceId: args.workspaceId,
      employeeId: args.employeeId,
      financialYear: args.financialYear,
      items: resolvedItems,
      totalDeclared,
      status: "draft",
      createdAt: now,
      updatedAt: now,
    });
    await audit(ctx, args.workspaceId, userId, "fbp.declaration.draft_saved", {
      declarationId: id,
      financialYear: args.financialYear,
      totalDeclared,
    });
    return id;
  },
});

export const submitFbpDeclaration = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    declarationId: v.id("fbpDeclarations"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    const member = await requireRole(ctx, userId, args.workspaceId, ["admin", "member"]);

    const decl = await ctx.db.get(args.declarationId);
    if (!decl || decl.workspaceId !== args.workspaceId) {
      throw new ConvexError("FBP declaration not found in workspace");
    }
    const emp = await ctx.db.get(decl.employeeId);
    if (member.role !== "admin" && emp?.userId !== userId) {
      throw new ConvexError("Forbidden: Cannot submit another employee's FBP declaration");
    }
    if (decl.status !== "draft" && decl.status !== "rejected") {
      throw new ConvexError("Only draft or rejected FBP declarations can be submitted");
    }

    await ctx.db.patch(decl._id, {
      status: "submitted",
      updatedAt: Date.now(),
    });
    await audit(ctx, args.workspaceId, userId, "fbp.declaration.submitted", {
      declarationId: decl._id,
      financialYear: decl.financialYear,
      totalDeclared: decl.totalDeclared,
    });
    return { success: true };
  },
});

export const reviewFbpDeclaration = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    declarationId: v.id("fbpDeclarations"),
    decision: v.union(v.literal("approved"), v.literal("rejected")),
    remarks: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const decl = await ctx.db.get(args.declarationId);
    if (!decl || decl.workspaceId !== args.workspaceId) {
      throw new ConvexError("FBP declaration not found in workspace");
    }
    if (decl.status !== "submitted") {
      throw new ConvexError("Only submitted FBP declarations can be reviewed");
    }

    const now = Date.now();
    await ctx.db.patch(decl._id, {
      status: args.decision,
      totalApproved: args.decision === "approved" ? decl.totalDeclared : 0,
      remarks: args.remarks,
      reviewedBy: userId,
      reviewedAt: now,
      updatedAt: now,
    });
    await audit(ctx, args.workspaceId, userId, `fbp.declaration.${args.decision}`, {
      declarationId: decl._id,
      remarks: args.remarks ?? null,
    });
    return { success: true };
  },
});

export const seedSyntheticComponents = internalMutation({
  args: {},
  handler: async (ctx) => {
    requireDevSeed();
    const ws = await ctx.db.query("workspaces").first();
    if (!ws) return { seeded: 0 };
    const now = Date.now();
    const defaults = [
      { code: "MEAL_VOUCHER", name: "Meal Vouchers", maxAnnualLimit: 26400, maxMonthlyLimit: 2200 },
      { code: "LTA", name: "Leave Travel Allowance", maxAnnualLimit: 50000, maxMonthlyLimit: 50000 },
      { code: "FUEL", name: "Fuel & Conveyance", maxAnnualLimit: 24000, maxMonthlyLimit: 2000 },
    ];
    let seeded = 0;
    for (const d of defaults) {
      const existing = await ctx.db
        .query("fbpComponents")
        .withIndex("by_workspace_code", (q) => q.eq("workspaceId", ws._id).eq("code", d.code))
        .first();
      if (!existing) {
        await ctx.db.insert("fbpComponents", {
          workspaceId: ws._id,
          code: d.code,
          name: d.name,
          maxAnnualLimit: d.maxAnnualLimit,
          maxMonthlyLimit: d.maxMonthlyLimit,
          isActive: true,
          createdBy: ws.ownerId,
          createdAt: now,
          updatedAt: now,
        });
        seeded++;
      }
    }
    return { workspaceId: ws._id, seeded };
  },
});
