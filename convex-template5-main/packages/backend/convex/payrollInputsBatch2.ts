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

// ── 1. LOP Days ─────────────────────────────────────────────────────────────

export const listLopEntries = query({
  args: { workspaceId: v.id("workspaces"), periodMonth: v.string() },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const rows = await ctx.db
      .query("payrollLopEntries")
      .withIndex("by_workspace_period", (q) =>
        q
          .eq("workspaceId", args.workspaceId)
          .eq("periodMonth", args.periodMonth),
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

export const addLopEntry = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
    periodMonth: v.string(),
    lopType: v.union(
      v.literal("lop"),
      v.literal("reversal"),
      v.literal("retrospective"),
    ),
    days: v.number(),
    remarks: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    await assertEmp(ctx, args.workspaceId, args.employeeId);

    if (args.days <= 0 || args.days > 31) {
      throw new ConvexError("LOP days must be between 0.5 and 31");
    }

    const now = Date.now();
    const id = await ctx.db.insert("payrollLopEntries", {
      workspaceId: args.workspaceId,
      employeeId: args.employeeId,
      periodMonth: args.periodMonth,
      lopType: args.lopType,
      days: args.days,
      remarks: args.remarks?.trim() || undefined,
      createdBy: userId,
      createdAt: now,
      updatedAt: now,
    });
    await audit(ctx, args.workspaceId, userId, "payroll.lop_added", {
      id,
      employeeId: args.employeeId,
      periodMonth: args.periodMonth,
      lopType: args.lopType,
      days: args.days,
    });
    return id;
  },
});

export const deleteLopEntry = mutation({
  args: { workspaceId: v.id("workspaces"), id: v.id("payrollLopEntries") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const row = await ctx.db.get(args.id);
    if (!row || row.workspaceId !== args.workspaceId) {
      throw new ConvexError("LOP entry not found");
    }
    await ctx.db.delete(args.id);
    await audit(ctx, args.workspaceId, userId, "payroll.lop_deleted", {
      id: args.id,
    });
    return { success: true };
  },
});

// ── 2. Stop Salary Processing & Release Salary ──────────────────────────────

export const listStopSalary = query({
  args: { workspaceId: v.id("workspaces"), periodMonth: v.string() },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const rows = await ctx.db
      .query("payrollStopSalary")
      .withIndex("by_workspace_period", (q) =>
        q
          .eq("workspaceId", args.workspaceId)
          .eq("periodMonth", args.periodMonth),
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

export const addStopSalary = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
    periodMonth: v.string(),
    reason: v.string(),
    remarks: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    await assertEmp(ctx, args.workspaceId, args.employeeId);

    if (!args.reason.trim()) {
      throw new ConvexError("Reason is required");
    }

    const now = Date.now();
    const id = await ctx.db.insert("payrollStopSalary", {
      workspaceId: args.workspaceId,
      employeeId: args.employeeId,
      periodMonth: args.periodMonth,
      reason: args.reason.trim(),
      remarks: args.remarks?.trim() || undefined,
      status: "stopped",
      createdBy: userId,
      createdAt: now,
      updatedAt: now,
    });
    await audit(ctx, args.workspaceId, userId, "payroll.stop_salary_added", {
      id,
      employeeId: args.employeeId,
      periodMonth: args.periodMonth,
    });
    return id;
  },
});

export const releaseStopSalary = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    id: v.id("payrollStopSalary"),
    releasedMonth: v.string(),
    releasedReason: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const row = await ctx.db.get(args.id);
    if (!row || row.workspaceId !== args.workspaceId) {
      throw new ConvexError("Stop salary record not found");
    }
    if (!args.releasedReason.trim()) {
      throw new ConvexError("Release reason is required");
    }

    await ctx.db.patch(args.id, {
      status: "released",
      releasedMonth: args.releasedMonth.trim(),
      releasedReason: args.releasedReason.trim(),
      updatedAt: Date.now(),
    });
    await audit(ctx, args.workspaceId, userId, "payroll.salary_released", {
      id: args.id,
      employeeId: row.employeeId,
    });
    return { success: true };
  },
});

export const deleteStopSalary = mutation({
  args: { workspaceId: v.id("workspaces"), id: v.id("payrollStopSalary") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const row = await ctx.db.get(args.id);
    if (!row || row.workspaceId !== args.workspaceId) {
      throw new ConvexError("Stop salary record not found");
    }
    await ctx.db.delete(args.id);
    await audit(ctx, args.workspaceId, userId, "payroll.stop_salary_deleted", {
      id: args.id,
    });
    return { success: true };
  },
});

// ── 3. Arrears ──────────────────────────────────────────────────────────────

export const listArrears = query({
  args: { workspaceId: v.id("workspaces"), periodMonth: v.string() },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const rows = await ctx.db
      .query("payrollArrears")
      .withIndex("by_workspace_period", (q) =>
        q
          .eq("workspaceId", args.workspaceId)
          .eq("periodMonth", args.periodMonth),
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

export const addArrear = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
    periodMonth: v.string(),
    effectiveFrom: v.string(),
    amount: v.number(),
    remarks: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    await assertEmp(ctx, args.workspaceId, args.employeeId);

    if (args.amount <= 0) {
      throw new ConvexError("Arrear amount must be greater than 0");
    }

    const now = Date.now();
    const id = await ctx.db.insert("payrollArrears", {
      workspaceId: args.workspaceId,
      employeeId: args.employeeId,
      periodMonth: args.periodMonth,
      effectiveFrom: args.effectiveFrom.trim(),
      amount: args.amount,
      remarks: args.remarks?.trim() || undefined,
      status: "pending",
      createdBy: userId,
      createdAt: now,
      updatedAt: now,
    });
    await audit(ctx, args.workspaceId, userId, "payroll.arrear_added", {
      id,
      employeeId: args.employeeId,
      amount: args.amount,
    });
    return id;
  },
});

export const processArrear = mutation({
  args: { workspaceId: v.id("workspaces"), id: v.id("payrollArrears") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const row = await ctx.db.get(args.id);
    if (!row || row.workspaceId !== args.workspaceId) {
      throw new ConvexError("Arrear record not found");
    }
    await ctx.db.patch(args.id, { status: "processed", updatedAt: Date.now() });
    await audit(ctx, args.workspaceId, userId, "payroll.arrear_processed", {
      id: args.id,
    });
    return { success: true };
  },
});

export const deleteArrear = mutation({
  args: { workspaceId: v.id("workspaces"), id: v.id("payrollArrears") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const row = await ctx.db.get(args.id);
    if (!row || row.workspaceId !== args.workspaceId) {
      throw new ConvexError("Arrear record not found");
    }
    await ctx.db.delete(args.id);
    return { success: true };
  },
});

// ── 4. Resettlement ─────────────────────────────────────────────────────────

export const listResettlements = query({
  args: { workspaceId: v.id("workspaces") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const rows = await ctx.db
      .query("payrollResettlements")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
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

export const addResettlement = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
    payoutMonth: v.string(),
    resettlementDate: v.string(),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    await assertEmp(ctx, args.workspaceId, args.employeeId);

    if (!args.reason.trim() || !args.resettlementDate.trim()) {
      throw new ConvexError("Resettlement Date and Reason are required");
    }

    const now = Date.now();
    const id = await ctx.db.insert("payrollResettlements", {
      workspaceId: args.workspaceId,
      employeeId: args.employeeId,
      payoutMonth: args.payoutMonth,
      resettlementDate: args.resettlementDate.trim(),
      reason: args.reason.trim(),
      status: "pending",
      createdBy: userId,
      createdAt: now,
      updatedAt: now,
    });
    await audit(ctx, args.workspaceId, userId, "payroll.resettlement_added", {
      id,
      employeeId: args.employeeId,
    });
    return id;
  },
});

export const deleteResettlement = mutation({
  args: { workspaceId: v.id("workspaces"), id: v.id("payrollResettlements") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const row = await ctx.db.get(args.id);
    if (!row || row.workspaceId !== args.workspaceId) {
      throw new ConvexError("Resettlement record not found");
    }
    await ctx.db.delete(args.id);
    return { success: true };
  },
});
