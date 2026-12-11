import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { audit } from "./auditLog";
import { requireRole } from "./orgs";
import { requireActiveSession } from "./sessions";

export const listPayoutBatches = query({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(),
    batchType: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const rows = await ctx.db
      .query("payrollPayoutBatches")
      .withIndex("by_workspace_period", (q) =>
        q
          .eq("workspaceId", args.workspaceId)
          .eq("periodMonth", args.periodMonth),
      )
      .collect();

    const filtered = args.batchType
      ? rows.filter((r) => r.batchType === args.batchType)
      : rows;
    return filtered.sort((a, b) => b.createdAt - a.createdAt);
  },
});

export const createPayoutBatch = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(),
    batchType: v.union(
      v.literal("bank_transfer"),
      v.literal("accounts_jv"),
      v.literal("cash_cheque"),
    ),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const run = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace_period", (q) =>
        q
          .eq("workspaceId", args.workspaceId)
          .eq("periodMonth", args.periodMonth),
      )
      .first();

    let employeeCount = run?.totalEmployees ?? 0;
    let totalAmount = run?.totalNetSalary ?? 0;

    if (args.batchType !== "accounts_jv" && run) {
      const holds = await ctx.db
        .query("payrollHoldPayouts")
        .withIndex("by_workspace_period", (q) =>
          q
            .eq("workspaceId", args.workspaceId)
            .eq("periodMonth", args.periodMonth),
        )
        .collect();
      if (holds.length > 0) {
        const heldEmpIds = new Set(holds.map((h) => h.employeeId));
        const runItems = await ctx.db
          .query("payrollItems")
          .withIndex("by_run", (q) => q.eq("payrollRunId", run._id))
          .collect();
        const heldNet = runItems
          .filter((item) => heldEmpIds.has(item.employeeId))
          .reduce((sum, item) => sum + (item.netSalary ?? 0), 0);
        employeeCount = Math.max(0, employeeCount - heldEmpIds.size);
        totalAmount = Math.max(0, totalAmount - heldNet);
      }
    }
    const now = Date.now();
    const prefix =
      args.batchType === "accounts_jv"
        ? "JV"
        : args.batchType === "cash_cheque"
          ? "CASH"
          : "BT";
    const batchNumber = `${prefix}-${args.periodMonth.replace("-", "")}-${String(now).slice(-4)}`;

    const id = await ctx.db.insert("payrollPayoutBatches", {
      workspaceId: args.workspaceId,
      periodMonth: args.periodMonth,
      batchType: args.batchType,
      batchNumber,
      employeeCount,
      totalAmount,
      status: "GENERATED",
      createdBy: userId,
      createdAt: now,
      updatedAt: now,
    });

    await audit(ctx, args.workspaceId, userId, "payroll.payout_batch_created", {
      id,
      batchType: args.batchType,
      batchNumber,
      periodMonth: args.periodMonth,
      totalAmount,
    });

    return { id, batchNumber, employeeCount, totalAmount };
  },
});

export const updatePayoutBatchStatus = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    id: v.id("payrollPayoutBatches"),
    status: v.union(
      v.literal("APPROVED"),
      v.literal("PAID"),
      v.literal("CANCELLED"),
    ),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const batch = await ctx.db.get(args.id);
    if (!batch || batch.workspaceId !== args.workspaceId) {
      throw new ConvexError("Payout batch not found");
    }

    await ctx.db.patch(args.id, {
      status: args.status,
      updatedAt: Date.now(),
    });
    await audit(ctx, args.workspaceId, userId, "payroll.payout_batch_updated", {
      id: args.id,
      status: args.status,
    });
    return { success: true };
  },
});

export const listHoldPayouts = query({
  args: { workspaceId: v.id("workspaces"), periodMonth: v.string() },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const rows = await ctx.db
      .query("payrollHoldPayouts")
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

export const addHoldPayout = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
    periodMonth: v.string(),
    holdReason: v.string(),
    remarks: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const emp = await ctx.db.get(args.employeeId);
    if (!emp || emp.workspaceId !== args.workspaceId) {
      throw new ConvexError("Employee not found in this workspace");
    }
    if (!args.holdReason.trim()) {
      throw new ConvexError("Hold Reason is required");
    }

    const id = await ctx.db.insert("payrollHoldPayouts", {
      workspaceId: args.workspaceId,
      employeeId: args.employeeId,
      periodMonth: args.periodMonth,
      holdReason: args.holdReason.trim(),
      remarks: args.remarks?.trim() || undefined,
      status: "HELD",
      createdBy: userId,
      createdAt: Date.now(),
    });

    await audit(ctx, args.workspaceId, userId, "payroll.payout_held", {
      id,
      employeeId: args.employeeId,
      periodMonth: args.periodMonth,
    });
    return id;
  },
});

export const deleteHoldPayout = mutation({
  args: { workspaceId: v.id("workspaces"), id: v.id("payrollHoldPayouts") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const row = await ctx.db.get(args.id);
    if (!row || row.workspaceId !== args.workspaceId) {
      throw new ConvexError("Hold payout record not found");
    }
    await ctx.db.delete(args.id);
    return { success: true };
  },
});

export const listPayslipMailerEmployees = query({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const records = await ctx.db
      .query("payrollPayslipRecords")
      .withIndex("by_workspace_period", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("periodMonth", args.periodMonth),
      )
      .collect();
    const recMap = new Map(records.map((r) => [r.employeeId, r]));

    const run = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace_period", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("periodMonth", args.periodMonth),
      )
      .first();

    const items = run
      ? await ctx.db
          .query("payrollItems")
          .withIndex("by_run", (q) => q.eq("payrollRunId", run._id))
          .collect()
      : [];
    const itemMap = new Map(items.map((it) => [it.employeeId, it]));

    return employees.map((emp) => {
      const rec = recMap.get(emp._id);
      const item = itemMap.get(emp._id);
      const itemAny = item as Record<string, unknown> | undefined;
      const rawAcct = emp.bankAccountNumber ?? "";
      const maskedAcct =
        rawAcct.length > 4
          ? `${"*".repeat(rawAcct.length - 4)}${rawAcct.slice(-4)}`
          : rawAcct;
      const empAny = emp as Record<string, unknown>;
      return {
        _id: emp._id,
        firstName: emp.firstName,
        lastName: emp.lastName,
        employeeIdNumber:
          emp.employeeIdNumber ?? emp._id.slice(-6).toUpperCase(),
        designation: emp.designation ?? "Associate",
        department: emp.department ?? "General",
        location: (empAny.workLocation as string | undefined) ?? "Bengaluru",
        bankName: emp.bankName ?? "",
        bankAccountNo: maskedAcct,
        panNumber: (empAny.panNumber as string | undefined) ?? "",
        pfNo: (empAny.pfNumber as string | undefined) ?? "",
        pfUan: (empAny.uanNumber as string | undefined) ?? "",
        email: emp.email ?? "",
        status: emp.status ?? "active",
        payslipReleased: rec?.payslipReleased ?? true,
        remarks: rec?.remarks ?? "",
        emailStatus: rec?.emailStatus ?? "not_sent",
        lastSentAt: rec?.lastSentAt,
        effectiveWorkDays: (itemAny?.paidDays as number | undefined) ?? 30,
        lopDays: (itemAny?.lopDays as number | undefined) ?? 0,
        basic: (itemAny?.basic as number | undefined) ?? 0,
        hra: (itemAny?.hra as number | undefined) ?? 0,
        specialAllowance: (itemAny?.specialAllowance as number | undefined) ?? 0,
        grossSalary: item?.grossSalary ?? 0,
        totalDeductions: item?.totalDeductions ?? 0,
        netSalary: item?.netSalary ?? 0,
        pfDeduction: (itemAny?.pfDeduction as number | undefined) ?? 0,
        ptDeduction: (itemAny?.ptDeduction as number | undefined) ?? 0,
        tdsDeduction: (itemAny?.tdsDeduction as number | undefined) ?? 0,
      };
    });
  },
});

export const savePayslipRemarks = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(),
    employeeIds: v.array(v.id("employees")),
    remarks: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    if (!args.remarks.trim()) {
      throw new ConvexError("Remarks cannot be empty");
    }
    if (args.employeeIds.length === 0) {
      throw new ConvexError("Please select at least one employee");
    }

    const now = Date.now();
    for (const employeeId of args.employeeIds) {
      const existing = await ctx.db
        .query("payrollPayslipRecords")
        .withIndex("by_workspace_emp_period", (q) =>
          q
            .eq("workspaceId", args.workspaceId)
            .eq("employeeId", employeeId)
            .eq("periodMonth", args.periodMonth),
        )
        .first();

      if (existing) {
        await ctx.db.patch(existing._id, {
          remarks: args.remarks.trim(),
          updatedBy: userId,
          updatedAt: now,
        });
      } else {
        await ctx.db.insert("payrollPayslipRecords", {
          workspaceId: args.workspaceId,
          periodMonth: args.periodMonth,
          employeeId,
          payslipReleased: true,
          remarks: args.remarks.trim(),
          emailStatus: "not_sent",
          updatedBy: userId,
          updatedAt: now,
        });
      }
    }

    await audit(ctx, args.workspaceId, userId, "payroll.payslip_remarks_saved", {
      periodMonth: args.periodMonth,
      count: args.employeeIds.length,
    });
    return { updated: args.employeeIds.length };
  },
});

export const updatePayslipEmployeeRelease = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(),
    employeeId: v.id("employees"),
    payslipReleased: v.boolean(),
    remarks: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const now = Date.now();
    const existing = await ctx.db
      .query("payrollPayslipRecords")
      .withIndex("by_workspace_emp_period", (q) =>
        q
          .eq("workspaceId", args.workspaceId)
          .eq("employeeId", args.employeeId)
          .eq("periodMonth", args.periodMonth),
      )
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        payslipReleased: args.payslipReleased,
        remarks: args.remarks ?? existing.remarks,
        updatedBy: userId,
        updatedAt: now,
      });
    } else {
      await ctx.db.insert("payrollPayslipRecords", {
        workspaceId: args.workspaceId,
        periodMonth: args.periodMonth,
        employeeId: args.employeeId,
        payslipReleased: args.payslipReleased,
        remarks: args.remarks,
        emailStatus: "not_sent",
        updatedBy: userId,
        updatedAt: now,
      });
    }

    await audit(
      ctx,
      args.workspaceId,
      userId,
      "payroll.payslip_employee_updated",
      {
        employeeId: args.employeeId,
        periodMonth: args.periodMonth,
        payslipReleased: args.payslipReleased,
      },
    );
    return { success: true };
  },
});

export const sendPayslipEmailsSandbox = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(),
    employeeIds: v.array(v.id("employees")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    if (args.employeeIds.length === 0) {
      throw new ConvexError("Please select at least one employee");
    }

    const now = Date.now();
    let sentCount = 0;
    let skippedCount = 0;

    for (const employeeId of args.employeeIds) {
      const emp = await ctx.db.get(employeeId);
      if (!emp || emp.workspaceId !== args.workspaceId || !emp.email?.trim()) {
        skippedCount++;
        continue;
      }

      const existing = await ctx.db
        .query("payrollPayslipRecords")
        .withIndex("by_workspace_emp_period", (q) =>
          q
            .eq("workspaceId", args.workspaceId)
            .eq("employeeId", employeeId)
            .eq("periodMonth", args.periodMonth),
        )
        .first();

      if (existing?.emailStatus === "sent_sandbox") {
        skippedCount++;
        continue;
      }

      if (existing) {
        await ctx.db.patch(existing._id, {
          emailStatus: "sent_sandbox",
          lastSentAt: now,
          updatedBy: userId,
          updatedAt: now,
        });
      } else {
        await ctx.db.insert("payrollPayslipRecords", {
          workspaceId: args.workspaceId,
          periodMonth: args.periodMonth,
          employeeId,
          payslipReleased: true,
          emailStatus: "sent_sandbox",
          lastSentAt: now,
          updatedBy: userId,
          updatedAt: now,
        });
      }
      sentCount++;
    }

    await audit(
      ctx,
      args.workspaceId,
      userId,
      "payroll.payslip_emails_sent_sandbox",
      {
        periodMonth: args.periodMonth,
        sentCount,
        skippedCount,
      },
    );
    return { sentCount, skippedCount };
  },
});
