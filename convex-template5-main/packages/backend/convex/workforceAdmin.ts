import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { audit } from "./auditLog";
import { requireRole } from "./orgs";
import { requireActiveSession } from "./sessions";

async function assertEmp(ctx: { db: any }, workspaceId: any, employeeId: any) {
  const emp = await ctx.db.get(employeeId);
  if (!emp || emp.workspaceId !== workspaceId) {
    throw new ConvexError("Employee not found in this workspace");
  }
  return emp;
}

// ── 1. Holiday List ─────────────────────────────────────────────────────────

export const listHolidays = query({
  args: { workspaceId: v.id("workspaces"), year: v.number() },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const rows = await ctx.db
      .query("workforceHolidays")
      .withIndex("by_workspace_year", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("year", args.year),
      )
      .collect();
    return rows.sort((a, b) => a.date.localeCompare(b.date));
  },
});

export const addHoliday = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    year: v.number(),
    occasion: v.string(),
    date: v.string(),
    isRestricted: v.boolean(),
    location: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    if (!args.occasion.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(args.date.trim())) {
      throw new ConvexError("Occasion and valid YYYY-MM-DD date are required");
    }

    const existing = await ctx.db
      .query("workforceHolidays")
      .withIndex("by_workspace_year", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("year", args.year),
      )
      .collect();
    if (existing.some((h) => h.date === args.date.trim())) {
      throw new ConvexError(`A holiday already exists on ${args.date.trim()}`);
    }

    const id = await ctx.db.insert("workforceHolidays", {
      workspaceId: args.workspaceId,
      year: args.year,
      occasion: args.occasion.trim(),
      date: args.date.trim(),
      isRestricted: args.isRestricted,
      location: args.location?.trim() || "All Locations",
      createdBy: userId,
      createdAt: Date.now(),
    });
    await audit(ctx, args.workspaceId, userId, "workforce.holiday_added", {
      id,
      date: args.date.trim(),
      occasion: args.occasion.trim(),
    });
    return id;
  },
});

export const deleteHoliday = mutation({
  args: { workspaceId: v.id("workspaces"), id: v.id("workforceHolidays") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const row = await ctx.db.get(args.id);
    if (!row || row.workspaceId !== args.workspaceId) {
      throw new ConvexError("Holiday not found");
    }
    await ctx.db.delete(args.id);
    await audit(ctx, args.workspaceId, userId, "workforce.holiday_deleted", {
      id: args.id,
    });
    return { success: true };
  },
});

// ── 2. Employee Leave & Transactions ────────────────────────────────────────

const LEAVE_TYPES = [
  { code: "CL", name: "Casual Leave" },
  { code: "SL", name: "Sick Leave" },
  { code: "EL", name: "Earned Leave" },
  { code: "RH", name: "Restricted Holiday" },
];

export const getEmployeeLeaveSummary = query({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
    year: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return { summary: [], transactions: [] };
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    await assertEmp(ctx, args.workspaceId, args.employeeId);

    const txns = await ctx.db
      .query("workforceLeaveTransactions")
      .withIndex("by_workspace_employee", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("employeeId", args.employeeId),
      )
      .collect();
    const yearTxns = txns.filter((t) => t.year === args.year);

    const summary = LEAVE_TYPES.map((lt) => {
      const ofType = yearTxns.filter((t) => t.leaveType === lt.name);
      const granted = ofType
        .filter((t) => t.transactionType === "grant")
        .reduce((s, t) => s + t.days, 0);
      const availed = ofType
        .filter((t) => t.transactionType === "avail")
        .reduce((s, t) => s + t.days, 0);
      const deducted = ofType
        .filter((t) => t.transactionType === "deduct")
        .reduce((s, t) => s + t.days, 0);
      const lapsed = ofType
        .filter((t) => t.transactionType === "lapse")
        .reduce((s, t) => s + t.days, 0);
      const balance = granted - availed - deducted - lapsed;
      return {
        code: lt.code,
        leaveType: lt.name,
        openingBalance: 0,
        granted,
        availed,
        applied: 0,
        deducted,
        lapsed,
        balance,
      };
    });

    return {
      summary,
      transactions: yearTxns.sort((a, b) => b.createdAt - a.createdAt),
    };
  },
});

export const postLeaveTransaction = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
    year: v.number(),
    leaveType: v.string(),
    transactionType: v.union(
      v.literal("grant"),
      v.literal("avail"),
      v.literal("deduct"),
      v.literal("lapse"),
    ),
    days: v.number(),
    fromDate: v.optional(v.string()),
    toDate: v.optional(v.string()),
    remarks: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    await assertEmp(ctx, args.workspaceId, args.employeeId);

    if (args.days <= 0) {
      throw new ConvexError("Days must be greater than 0");
    }

    const id = await ctx.db.insert("workforceLeaveTransactions", {
      workspaceId: args.workspaceId,
      employeeId: args.employeeId,
      year: args.year,
      leaveType: args.leaveType,
      transactionType: args.transactionType,
      days: args.days,
      fromDate: args.fromDate,
      toDate: args.toDate,
      remarks: args.remarks?.trim() || undefined,
      createdBy: userId,
      createdAt: Date.now(),
    });
    await audit(ctx, args.workspaceId, userId, "workforce.leave_transaction", {
      id,
      employeeId: args.employeeId,
      leaveType: args.leaveType,
      transactionType: args.transactionType,
      days: args.days,
    });
    return id;
  },
});

// ── 3. Leave Granter ────────────────────────────────────────────────────────

export const listLeaveGrants = query({
  args: { workspaceId: v.id("workspaces"), year: v.number() },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const rows = await ctx.db
      .query("workforceLeaveGrants")
      .withIndex("by_workspace_year", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("year", args.year),
      )
      .collect();

    const out = [];
    for (const r of rows) {
      const emp = await ctx.db.get(r.employeeId);
      out.push({
        ...r,
        employeeName: emp ? `${emp.firstName} ${emp.lastName}` : "Unknown",
        employeeCode: emp?.employeeIdNumber ?? "",
      });
    }
    return out.sort((a, b) => b.createdAt - a.createdAt);
  },
});

export const grantLeave = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    year: v.number(),
    grantType: v.string(),
    leaveType: v.string(),
    scheme: v.string(),
    employeeId: v.id("employees"),
    days: v.number(),
    remarks: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    await assertEmp(ctx, args.workspaceId, args.employeeId);

    if (args.days <= 0) throw new ConvexError("Grant days must be > 0");

    const now = Date.now();
    const grantId = await ctx.db.insert("workforceLeaveGrants", {
      workspaceId: args.workspaceId,
      year: args.year,
      grantType: args.grantType,
      leaveType: args.leaveType,
      scheme: args.scheme,
      employeeId: args.employeeId,
      days: args.days,
      remarks: args.remarks?.trim() || undefined,
      grantedBy: userId,
      createdAt: now,
    });

    await ctx.db.insert("workforceLeaveTransactions", {
      workspaceId: args.workspaceId,
      employeeId: args.employeeId,
      year: args.year,
      leaveType: args.leaveType,
      transactionType: "grant",
      days: args.days,
      remarks: args.remarks?.trim() || `Leave Grant (${args.grantType})`,
      createdBy: userId,
      createdAt: now,
    });

    await audit(ctx, args.workspaceId, userId, "workforce.leave_granted", {
      grantId,
      employeeId: args.employeeId,
      leaveType: args.leaveType,
      days: args.days,
    });
    return grantId;
  },
});

export const deleteLeaveGrant = mutation({
  args: { workspaceId: v.id("workspaces"), id: v.id("workforceLeaveGrants") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const row = await ctx.db.get(args.id);
    if (!row || row.workspaceId !== args.workspaceId) {
      throw new ConvexError("Grant record not found");
    }
    await ctx.db.delete(args.id);
    return { success: true };
  },
});

// ── 4. Employee Week Days ───────────────────────────────────────────────────

export const listEmployeeWeekDays = query({
  args: { workspaceId: v.id("workspaces") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const rows = await ctx.db
      .query("workforceEmployeeWeekDays")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const out = [];
    for (const r of rows) {
      const emp = await ctx.db.get(r.employeeId);
      out.push({
        ...r,
        employeeName: emp ? `${emp.firstName} ${emp.lastName}` : "Unknown",
      });
    }
    return out.sort((a, b) => b.updatedAt - a.updatedAt);
  },
});

export const saveEmployeeWeekDays = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
    fromDate: v.string(),
    toDate: v.string(),
    sunday: v.string(),
    monday: v.string(),
    tuesday: v.string(),
    wednesday: v.string(),
    thursday: v.string(),
    friday: v.string(),
    saturday: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    await assertEmp(ctx, args.workspaceId, args.employeeId);

    if (args.toDate < args.fromDate) {
      throw new ConvexError("To Date must be on or after From Date");
    }

    const id = await ctx.db.insert("workforceEmployeeWeekDays", {
      workspaceId: args.workspaceId,
      employeeId: args.employeeId,
      fromDate: args.fromDate,
      toDate: args.toDate,
      sunday: args.sunday,
      monday: args.monday,
      tuesday: args.tuesday,
      wednesday: args.wednesday,
      thursday: args.thursday,
      friday: args.friday,
      saturday: args.saturday,
      modifiedBy: userId,
      updatedAt: Date.now(),
    });
    await audit(ctx, args.workspaceId, userId, "workforce.weekdays_saved", {
      id,
      employeeId: args.employeeId,
    });
    return id;
  },
});

export const deleteEmployeeWeekDays = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    id: v.id("workforceEmployeeWeekDays"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const row = await ctx.db.get(args.id);
    if (!row || row.workspaceId !== args.workspaceId) {
      throw new ConvexError("Week day pattern not found");
    }
    await ctx.db.delete(args.id);
    return { success: true };
  },
});

// ── 5. Leave Type Reviewer ──────────────────────────────────────────────────

export const listLeaveReviewers = query({
  args: { workspaceId: v.id("workspaces") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const rows = await ctx.db
      .query("workforceLeaveReviewers")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const out = [];
    for (const r of rows) {
      const r1 = r.reviewer1Id ? await ctx.db.get(r.reviewer1Id) : null;
      const r2 = r.reviewer2Id ? await ctx.db.get(r.reviewer2Id) : null;
      out.push({
        ...r,
        reviewer1Name: r1 ? `${r1.firstName} ${r1.lastName}` : "Reporting Manager",
        reviewer2Name: r2 ? `${r2.firstName} ${r2.lastName}` : "—",
      });
    }
    return out.sort((a, b) => b.updatedAt - a.updatedAt);
  },
});

export const saveLeaveReviewer = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    leaveScheme: v.string(),
    leaveType: v.string(),
    reviewer1Id: v.optional(v.id("employees")),
    reviewer2Id: v.optional(v.id("employees")),
    provider: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const id = await ctx.db.insert("workforceLeaveReviewers", {
      workspaceId: args.workspaceId,
      leaveScheme: args.leaveScheme,
      leaveType: args.leaveType,
      reviewer1Id: args.reviewer1Id,
      reviewer2Id: args.reviewer2Id,
      provider: args.provider,
      updatedAt: Date.now(),
    });
    await audit(ctx, args.workspaceId, userId, "workforce.reviewer_saved", {
      id,
      leaveType: args.leaveType,
    });
    return id;
  },
});

export const deleteLeaveReviewer = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    id: v.id("workforceLeaveReviewers"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const row = await ctx.db.get(args.id);
    if (!row || row.workspaceId !== args.workspaceId) {
      throw new ConvexError("Reviewer config not found");
    }
    await ctx.db.delete(args.id);
    return { success: true };
  },
});

// ── 6. Leave Recalculator ───────────────────────────────────────────────────

export const listLeaveRecalculations = query({
  args: { workspaceId: v.id("workspaces") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const rows = await ctx.db
      .query("workforceLeaveRecalculations")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const out = [];
    for (const r of rows) {
      const emp = await ctx.db.get(r.employeeId);
      out.push({
        ...r,
        employeeName: emp ? `${emp.firstName} ${emp.lastName}` : "Unknown",
      });
    }
    return out.sort((a, b) => b.createdAt - a.createdAt);
  },
});

export const recalculateEmployeeLeave = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
    leavingDate: v.string(),
    adjustedNoticeDays: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    await assertEmp(ctx, args.workspaceId, args.employeeId);

    const txns = await ctx.db
      .query("workforceLeaveTransactions")
      .withIndex("by_workspace_employee", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("employeeId", args.employeeId),
      )
      .collect();
    const prevBal = txns.reduce(
      (s, t) =>
        t.transactionType === "grant" ? s + t.days : s - t.days,
      0,
    );
    const recalcBal = Math.max(0, prevBal - args.adjustedNoticeDays);

    const id = await ctx.db.insert("workforceLeaveRecalculations", {
      workspaceId: args.workspaceId,
      employeeId: args.employeeId,
      leavingDate: args.leavingDate,
      previousBalance: prevBal,
      recalculatedBalance: recalcBal,
      adjustedNoticeDays: args.adjustedNoticeDays,
      status: "COMPLETED",
      createdBy: userId,
      createdAt: Date.now(),
    });
    await audit(ctx, args.workspaceId, userId, "workforce.leave_recalculated", {
      id,
      employeeId: args.employeeId,
      prevBal,
      recalcBal,
    });
    return id;
  },
});
