import { requireActiveSession } from "./sessions";
import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { audit } from "./auditLog";
import { requireRole } from "./orgs";
import type { Doc, Id } from "./_generated/dataModel";

// ═════════════════════════════════════════════════════════════════════════════
// EFFECTIVE-DATED SALARY REVISIONS & PRORATION ENGINE
// ═════════════════════════════════════════════════════════════════════════════

function isValidIsoDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const d = new Date(`${dateStr}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) return false;
  return d.toISOString().slice(0, 10) === dateStr;
}

/**
 * Creates an effective-dated salary revision request.
 */
export const createSalaryRevision = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
    revisedGrossSalary: v.number(),
    revisedBasicSalary: v.number(),
    allowances: v.array(v.object({ name: v.string(), amount: v.number() })),
    deductions: v.array(v.object({ name: v.string(), amount: v.number() })),
    effectiveDate: v.string(), // "YYYY-MM-DD"
    arrearEffectiveDate: v.optional(v.string()), // "YYYY-MM-DD"
    payoutDate: v.optional(v.string()), // "YYYY-MM-DD"
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    if (!isValidIsoDate(args.effectiveDate)) {
      throw new ConvexError("Invalid effectiveDate: must be a valid YYYY-MM-DD date");
    }
    if (args.arrearEffectiveDate !== undefined && !isValidIsoDate(args.arrearEffectiveDate)) {
      throw new ConvexError("Invalid arrearEffectiveDate: must be a valid YYYY-MM-DD date");
    }
    if (args.payoutDate !== undefined && !isValidIsoDate(args.payoutDate)) {
      throw new ConvexError("Invalid payoutDate: must be a valid YYYY-MM-DD date");
    }
    if (args.arrearEffectiveDate && args.arrearEffectiveDate > args.effectiveDate) {
      throw new ConvexError("arrearEffectiveDate cannot be after effectiveDate");
    }
    if (args.payoutDate && args.payoutDate < args.effectiveDate) {
      throw new ConvexError("payoutDate cannot be before effectiveDate");
    }

    const emp = await ctx.db.get(args.employeeId);
    if (!emp || emp.workspaceId !== args.workspaceId) {
      throw new ConvexError("Employee not found in workspace");
    }

    if (args.revisedGrossSalary <= 0) {
      throw new ConvexError("Revised gross salary must be greater than zero");
    }
    if (args.revisedBasicSalary < 0) {
      throw new ConvexError("Revised basic salary cannot be negative");
    }
    for (const a of args.allowances) {
      if (a.amount < 0) {
        throw new ConvexError(`Allowance "${a.name}" cannot be negative`);
      }
    }
    for (const d of args.deductions) {
      if (d.amount < 0) {
        throw new ConvexError(`Deduction "${d.name}" cannot be negative`);
      }
    }
    const componentSum =
      args.revisedBasicSalary +
      args.allowances.reduce((acc, a) => acc + a.amount, 0);
    if (Math.abs(componentSum - args.revisedGrossSalary) > 0.01) {
      throw new ConvexError(
        `Salary reconciliation failed: basic + allowances (${componentSum}) must equal revisedGrossSalary (${args.revisedGrossSalary})`,
      );
    }

    // Check duplicate & overlapping revisions for this employee
    const existingRevisions = await ctx.db
      .query("salaryRevisions")
      .withIndex("by_employee", (q) => q.eq("employeeId", args.employeeId))
      .collect();
    for (const rev of existingRevisions) {
      if (rev.status === "rejected") continue;
      if (rev.effectiveDate === args.effectiveDate) {
        throw new ConvexError(
          `Duplicate salary revision: a ${rev.status} revision already exists for effectiveDate ${args.effectiveDate}`,
        );
      }
      if (rev.status === "pending_approval") {
        throw new ConvexError(
          `Overlapping salary revision: employee already has a pending revision (${rev.effectiveDate})`,
        );
      }
      if (rev.status === "approved" && rev.effectiveDate > args.effectiveDate) {
        throw new ConvexError(
          `Overlapping salary revision: effectiveDate ${args.effectiveDate} precedes approved revision (${rev.effectiveDate})`,
        );
      }
    }

    // Get current active salary to record baseline
    const currentSalaries = await ctx.db
      .query("salaries")
      .withIndex("by_employee", (q) => q.eq("employeeId", args.employeeId))
      .order("desc")
      .collect();

    const previousGrossSalary = currentSalaries[0]?.grossSalary ?? 0;
    const previousBasicSalary = currentSalaries[0]?.basicSalary ?? 0;

    const now = Date.now();
    const revisionId = await ctx.db.insert("salaryRevisions", {
      workspaceId: args.workspaceId,
      employeeId: args.employeeId,
      previousGrossSalary,
      revisedGrossSalary: args.revisedGrossSalary,
      previousBasicSalary,
      revisedBasicSalary: args.revisedBasicSalary,
      allowances: args.allowances,
      deductions: args.deductions,
      effectiveDate: args.effectiveDate,
      ...(args.arrearEffectiveDate ? { arrearEffectiveDate: args.arrearEffectiveDate } : {}),
      ...(args.payoutDate ? { payoutDate: args.payoutDate } : {}),
      reason: args.reason.trim(),
      status: "pending_approval",
      createdById: userId,
      createdAt: now,
    });

    await audit(ctx, args.workspaceId, userId, "salary_revision.create", {
      revisionId,
      employeeId: args.employeeId,
      effectiveDate: args.effectiveDate,
      revisedGrossSalary: args.revisedGrossSalary,
    });

    return revisionId;
  },
});

/**
 * Approves a salary revision and commits it into the salaries collection.
 */
export const approveSalaryRevision = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    revisionId: v.id("salaryRevisions"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const revision = await ctx.db.get(args.revisionId);
    if (!revision || revision.workspaceId !== args.workspaceId) {
      throw new ConvexError("Salary revision not found");
    }

    if (revision.status !== "pending_approval") {
      throw new ConvexError(`Cannot approve revision with status ${revision.status}`);
    }

    if (!revision.createdById) {
      throw new ConvexError(
        "Maker-Checker: salary revision is missing createdById metadata. Reconcile creator before approval.",
      );
    }

    let singleAdminSelfApproval = false;

    if (revision.createdById === userId) {
      const members = await ctx.db
        .query("members")
        .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
        .collect();
      const activeAdmins = members.filter(
        (m) =>
          (m.role === "admin" || m.role === "owner") &&
          m.status !== "suspended",
      );

      if (activeAdmins.length > 1) {
        throw new ConvexError(
          "Maker-Checker violation: creator cannot approve their own salary revision",
        );
      }

      const workspace = await ctx.db.get(args.workspaceId);
      if (!workspace?.allowSingleAdminSelfApproval) {
        throw new ConvexError(
          "Maker-Checker: self-approval is disabled by workspace policy",
        );
      }
      singleAdminSelfApproval = true;
    }

    const now = Date.now();
    const effectiveTimestamp = new Date(revision.effectiveDate).getTime();

    // Insert new formal salary structure record
    const salaryId = await ctx.db.insert("salaries", {
      workspaceId: args.workspaceId,
      employeeId: revision.employeeId,
      basicSalary: revision.revisedBasicSalary,
      grossSalary: revision.revisedGrossSalary,
      allowances: revision.allowances,
      deductions: revision.deductions,
      effectiveDate: effectiveTimestamp,
      createdAt: now,
    });

    // Mark revision approved
    await ctx.db.patch(revision._id, {
      status: "approved",
      approvedById: userId,
      approvedAt: now,
    });

    await audit(ctx, args.workspaceId, userId, "salary_revision.approve", {
      revisionId: revision._id,
      employeeId: revision.employeeId,
      effectiveDate: revision.effectiveDate,
      salaryId,
      ...(singleAdminSelfApproval ? { singleAdminSelfApproval: true } : {}),
    });

    return { success: true, salaryId };
  },
});

/**
 * Rejects a pending salary revision with a mandatory reason.
 */
export const rejectSalaryRevision = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    revisionId: v.id("salaryRevisions"),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const trimmedReason = args.reason.trim();
    if (!trimmedReason) {
      throw new ConvexError("Rejection reason is required");
    }

    const revision = await ctx.db.get(args.revisionId);
    if (!revision || revision.workspaceId !== args.workspaceId) {
      throw new ConvexError("Salary revision not found");
    }

    if (revision.status !== "pending_approval") {
      throw new ConvexError(`Cannot reject revision with status ${revision.status}`);
    }

    if (revision.createdById && revision.createdById === userId) {
      const members = await ctx.db
        .query("members")
        .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
        .collect();
      const activeAdmins = members.filter(
        (m) =>
          (m.role === "admin" || m.role === "owner") &&
          m.status !== "suspended",
      );

      if (activeAdmins.length > 1) {
        throw new ConvexError(
          "Maker-Checker violation: creator cannot reject their own salary revision",
        );
      }

      const workspace = await ctx.db.get(args.workspaceId);
      if (!workspace?.allowSingleAdminSelfApproval) {
        throw new ConvexError(
          "Maker-Checker: self-rejection is disabled by workspace policy",
        );
      }
    }

    const now = Date.now();
    await ctx.db.patch(revision._id, {
      status: "rejected",
      rejectionReason: trimmedReason,
      rejectedById: userId,
      rejectedAt: now,
    });

    await audit(ctx, args.workspaceId, userId, "salary_revision.reject", {
      revisionId: revision._id,
      employeeId: revision.employeeId,
      reason: trimmedReason,
    });

    return { success: true };
  },
});

/**
 * Lists salary revisions for an employee or entire workspace.
 */
export const listSalaryRevisions = query({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.optional(v.id("employees")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    if (args.employeeId) {
      return await ctx.db
        .query("salaryRevisions")
        .withIndex("by_employee", (q) => q.eq("employeeId", args.employeeId!))
        .order("desc")
        .collect();
    }

    const revisions = await ctx.db
      .query("salaryRevisions")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .order("desc")
      .collect();

    return await Promise.all(
      revisions.map(async (r) => {
        const emp = await ctx.db.get(r.employeeId);
        return {
          ...r,
          employeeName: emp ? `${emp.firstName} ${emp.lastName}` : "Unknown",
          department: emp?.department || "General",
        };
      })
    );
  },
});

// ═════════════════════════════════════════════════════════════════════════════
// INCENTIVE & VARIABLE PAY MANAGEMENT
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Schedules an incentive, bonus, or variable pay component.
 */
export const createIncentive = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
    title: v.string(),
    type: v.union(v.literal("one_time"), v.literal("recurring_monthly"), v.literal("bonus"), v.literal("variable")),
    amount: v.number(),
    periodMonth: v.string(), // "YYYY-MM"
    endPeriodMonth: v.optional(v.string()),
    isTaxable: v.boolean(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    if (args.amount <= 0) {
      throw new ConvexError("Incentive amount must be greater than zero");
    }

    const now = Date.now();
    const incentiveId = await ctx.db.insert("incentivesAndVariablePay", {
      workspaceId: args.workspaceId,
      employeeId: args.employeeId,
      title: args.title.trim(),
      type: args.type,
      amount: args.amount,
      periodMonth: args.periodMonth,
      endPeriodMonth: args.endPeriodMonth,
      isTaxable: args.isTaxable,
      status: "draft",
      createdAt: now,
    });

    await audit(ctx, args.workspaceId, userId, "incentive.create", {
      incentiveId,
      employeeId: args.employeeId,
      amount: args.amount,
      periodMonth: args.periodMonth,
    });

    return incentiveId;
  },
});

/**
 * Approves an incentive for payroll inclusion.
 */
export const approveIncentive = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    incentiveId: v.id("incentivesAndVariablePay"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const item = await ctx.db.get(args.incentiveId);
    if (!item || item.workspaceId !== args.workspaceId) {
      throw new ConvexError("Incentive record not found");
    }

    const now = Date.now();
    await ctx.db.patch(item._id, {
      status: "approved",
      approvedById: userId,
      approvedAt: now,
    });

    await audit(ctx, args.workspaceId, userId, "incentive.approve", {
      incentiveId: item._id,
      amount: item.amount,
    });

    return { success: true };
  },
});

/**
 * Lists incentives for a payroll period or employee.
 */
export const listIncentives = query({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.optional(v.string()),
    employeeId: v.optional(v.id("employees")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    let items = await ctx.db
      .query("incentivesAndVariablePay")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .order("desc")
      .collect();

    if (args.periodMonth) {
      items = items.filter((it) => {
        if (it.type === "recurring_monthly") {
          const start = it.periodMonth;
          const end = it.endPeriodMonth || "9999-12";
          return args.periodMonth! >= start && args.periodMonth! <= end;
        }
        return it.periodMonth === args.periodMonth;
      });
    }

    if (args.employeeId) {
      items = items.filter((it) => it.employeeId === args.employeeId);
    }

    return await Promise.all(
      items.map(async (it) => {
        const emp = await ctx.db.get(it.employeeId);
        return {
          ...it,
          employeeName: emp ? `${emp.firstName} ${emp.lastName}` : "Unknown",
        };
      })
    );
  },
});


/**
 * Reconciles missing createdById metadata on historical salary revisions.
 */
export const reconcileHistoricalRevisionCreator = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    revisionId: v.id("salaryRevisions"),
    createdById: v.id("users"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const revision = await ctx.db.get(args.revisionId);
    if (!revision || revision.workspaceId !== args.workspaceId) {
      throw new ConvexError("Salary revision not found");
    }
    if (revision.createdById) {
      throw new ConvexError("Salary revision already has createdById metadata");
    }

    const creatorMember = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", args.createdById).eq("workspaceId", args.workspaceId),
      )
      .unique();
    if (!creatorMember || creatorMember.status === "suspended" || (creatorMember.role !== "admin" && creatorMember.role !== "owner")) {
      throw new ConvexError("Reconciled creator must be an active workspace member");
    }

    await ctx.db.patch(revision._id, {
      createdById: args.createdById,
    });

    await audit(ctx, args.workspaceId, userId, "salary_revision.reconcile_historical_creator", {
      revisionId: revision._id,
      reconciledCreatedById: args.createdById,
    });

    return { success: true };
  },
});
