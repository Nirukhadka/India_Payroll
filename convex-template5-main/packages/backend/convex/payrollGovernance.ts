import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { audit } from "./auditLog";
import { requireRole } from "./orgs";

// ── 1. Payroll Inputs Queries & Mutations ────────────────────────────────────

export const listPayrollInputs = query({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(), // "YYYY-MM"
    department: v.optional(v.string()),
    inputType: v.optional(v.string()),
    status: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const inputs = await ctx.db
      .query("payrollInputs")
      .withIndex("by_workspace_period", (q) =>
        q
          .eq("workspaceId", args.workspaceId)
          .eq("periodMonth", args.periodMonth),
      )
      .order("desc")
      .collect();

    const employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const empMap = new Map(employees.map((e) => [e._id, e]));

    const userIds = new Set<string>();
    for (const inp of inputs) {
      if (inp.enteredById) userIds.add(inp.enteredById);
      if (inp.approvedById) userIds.add(inp.approvedById);
    }
    const userMap = new Map<string, string>();
    await Promise.all(
      Array.from(userIds).map(async (uid) => {
        const u = await ctx.db.get(uid as any);
        if (u) {
          userMap.set(u._id, (u as any).name ?? (u as any).email ?? "Admin");
        }
      }),
    );

    let result = inputs.map((inp) => {
      const emp = empMap.get(inp.employeeId);
      return {
        ...inp,
        employeeName: emp
          ? `${emp.firstName} ${emp.lastName}`.trim()
          : "Unknown Employee",
        employeeCode:
          emp?.employeeIdNumber ?? inp.employeeId.slice(-6).toUpperCase(),
        department: emp?.department ?? "General",
        enteredByName: userMap.get(inp.enteredById) ?? "Admin",
        approvedByName: inp.approvedById
          ? userMap.get(inp.approvedById) ?? "Admin"
          : null,
      };
    });

    if (args.department && args.department !== "all") {
      result = result.filter((i) => i.department === args.department);
    }
    if (args.inputType && args.inputType !== "all") {
      result = result.filter((i) => i.inputType === args.inputType);
    }
    if (args.status && args.status !== "all") {
      result = result.filter((i) => i.status === args.status);
    }

    return result;
  },
});

export const addPayrollInput = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
    periodMonth: v.string(), // "YYYY-MM"
    inputType: v.union(
      v.literal("bonus"),
      v.literal("variable_pay"),
      v.literal("incentive"),
      v.literal("reimbursement"),
      v.literal("arrears"),
      v.literal("custom_deduction"),
      v.literal("advance_salary"),
      v.literal("overtime"),
      v.literal("one_time_allowance"),
    ),
    amount: v.number(),
    effectiveDate: v.string(), // "YYYY-MM-DD"
    description: v.string(),
    supportingReference: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    if (args.amount <= 0) {
      throw new ConvexError("Input amount must be greater than zero.");
    }
    if (!args.description.trim()) {
      throw new ConvexError("Description is mandatory.");
    }

    // Verify payroll controls: if inputs are locked for this period, reject addition
    const control = await ctx.db
      .query("payrollControls")
      .withIndex("by_workspace_period", (q) =>
        q
          .eq("workspaceId", args.workspaceId)
          .eq("periodMonth", args.periodMonth),
      )
      .first();

    if (control?.payrollInputsLocked) {
      throw new ConvexError(
        `Payroll inputs for period ${args.periodMonth} are locked. Unlock governance is required before modifying inputs.`,
      );
    }

    const employee = await ctx.db.get(args.employeeId);
    if (!employee || employee.workspaceId !== args.workspaceId) {
      throw new ConvexError("Employee not found in workspace.");
    }

    const now = Date.now();
    const inputId = await ctx.db.insert("payrollInputs", {
      workspaceId: args.workspaceId,
      employeeId: args.employeeId,
      periodMonth: args.periodMonth,
      inputType: args.inputType,
      amount: args.amount,
      effectiveDate: args.effectiveDate,
      description: args.description.trim(),
      supportingReference: args.supportingReference?.trim(),
      status: "approved", // Auto-approved when entered by authorized Admin
      enteredById: userId,
      approvedById: userId,
      approvedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    const user = await ctx.db.get(userId);
    const actorName = user?.name ?? "Admin";

    // Record Immutable Governance Audit
    await ctx.db.insert("payrollGovernanceAudit", {
      workspaceId: args.workspaceId,
      periodMonth: args.periodMonth,
      event: "INPUT_CREATED",
      employeeId: args.employeeId,
      actorUserId: userId,
      actorName,
      reason: `Created ${args.inputType.replace("_", " ")} of ₹${args.amount}: ${args.description}`,
      newState: "approved",
      timestamp: now,
    });

    await audit(ctx, args.workspaceId, userId, "payroll.input_created", {
      inputId,
      employeeId: args.employeeId,
      inputType: args.inputType,
      amount: args.amount,
      periodMonth: args.periodMonth,
    });

    return { inputId, success: true };
  },
});

export const updatePayrollInput = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    inputId: v.id("payrollInputs"),
    amount: v.number(),
    description: v.string(),
    supportingReference: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const input = await ctx.db.get(args.inputId);
    if (!input || input.workspaceId !== args.workspaceId) {
      throw new ConvexError("Payroll input not found.");
    }

    // Verify inputs are not locked
    const control = await ctx.db
      .query("payrollControls")
      .withIndex("by_workspace_period", (q) =>
        q
          .eq("workspaceId", args.workspaceId)
          .eq("periodMonth", input.periodMonth),
      )
      .first();

    if (control?.payrollInputsLocked) {
      throw new ConvexError(
        `Cannot edit payroll input: period ${input.periodMonth} is locked.`,
      );
    }

    if (input.status === "applied") {
      throw new ConvexError(
        "Cannot modify input that has already been applied into finalized payroll.",
      );
    }

    const previousAmount = input.amount;
    const now = Date.now();

    await ctx.db.patch(args.inputId, {
      amount: args.amount,
      description: args.description.trim(),
      supportingReference: args.supportingReference?.trim(),
      updatedAt: now,
    });

    const user = await ctx.db.get(userId);
    await ctx.db.insert("payrollGovernanceAudit", {
      workspaceId: args.workspaceId,
      periodMonth: input.periodMonth,
      event: "INPUT_UPDATED",
      employeeId: input.employeeId,
      actorUserId: userId,
      actorName: user?.name ?? "Admin",
      reason: `Updated amount from ₹${previousAmount} to ₹${args.amount}. Reason: ${args.description}`,
      previousState: String(previousAmount),
      newState: String(args.amount),
      timestamp: now,
    });

    return { success: true };
  },
});

export const deletePayrollInput = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    inputId: v.id("payrollInputs"),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const input = await ctx.db.get(args.inputId);
    if (!input || input.workspaceId !== args.workspaceId) {
      throw new ConvexError("Payroll input not found.");
    }

    const control = await ctx.db
      .query("payrollControls")
      .withIndex("by_workspace_period", (q) =>
        q
          .eq("workspaceId", args.workspaceId)
          .eq("periodMonth", input.periodMonth),
      )
      .first();

    if (control?.payrollInputsLocked) {
      throw new ConvexError(
        `Cannot delete payroll input: period ${input.periodMonth} is locked.`,
      );
    }

    if (input.status === "applied") {
      throw new ConvexError(
        "Cannot delete an input that is already applied to finalized payroll.",
      );
    }

    await ctx.db.delete(args.inputId);

    const user = await ctx.db.get(userId);
    await ctx.db.insert("payrollGovernanceAudit", {
      workspaceId: args.workspaceId,
      periodMonth: input.periodMonth,
      event: "INPUT_REJECTED",
      employeeId: input.employeeId,
      actorUserId: userId,
      actorName: user?.name ?? "Admin",
      reason: `Deleted ${input.inputType} (₹${input.amount}): ${args.reason}`,
      previousState: input.status,
      newState: "deleted",
      timestamp: Date.now(),
    });

    return { success: true };
  },
});

// ── 2. Module C: Input Validation & Readiness Engine ──────────────────────────

export const getPayrollValidationReport = query({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(), // "YYYY-MM"
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .filter((q) => q.eq(q.field("status"), "active"))
      .collect();

    const bankDetails = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const bankMap = new Map(
      bankDetails.map((b) => [
        b._id,
        { accountNumber: b.bankAccountNumber, ifscCode: b.ifscCode },
      ]),
    );

    const salaries = await ctx.db
      .query("salaries")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const salaryMap = new Map(salaries.map((s) => [s.employeeId, s]));

    const inputs = await ctx.db
      .query("payrollInputs")
      .withIndex("by_workspace_period", (q) =>
        q
          .eq("workspaceId", args.workspaceId)
          .eq("periodMonth", args.periodMonth),
      )
      .collect();

    // Check attendance exceptions
    const attendance = await ctx.db
      .query("attendance")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const startDate = `${args.periodMonth}-01`;
    const endDate = `${args.periodMonth}-31`;
    const periodAttendance = attendance.filter(
      (a) => a.date >= startDate && a.date <= endDate,
    );
    const unverifiedAttendance = periodAttendance.filter(
      (a) =>
        a.completionStatus === "missing_in" ||
        a.completionStatus === "missing_out" ||
        a.completionStatus === "single_punch",
    );
    const unverifiedEmpIds = new Set(
      unverifiedAttendance.map((a) => a.employeeId),
    );

    const validationErrors: Array<{
      employeeId: string;
      employeeName: string;
      employeeCode: string;
      department: string;
      category:
        | "MISSING_SALARY"
        | "MISSING_BANK"
        | "STATUTORY_GAP"
        | "UNRESOLVED_ATTENDANCE"
        | "INVALID_INPUT";
      severity: "blocking" | "warning";
      message: string;
      correctionAction: string;
    }> = [];

    const blockedEmployeeIds = new Set<string>();

    for (const emp of employees) {
      const empName = `${emp.firstName} ${emp.lastName}`.trim();
      const empCode = emp.employeeIdNumber ?? emp._id.slice(-6).toUpperCase();
      const dept = emp.department ?? "General";

      // Check 1: Missing Salary Structure
      const salary = salaryMap.get(emp._id);
      if (!salary) {
        validationErrors.push({
          employeeId: emp._id,
          employeeName: empName,
          employeeCode: empCode,
          department: dept,
          category: "MISSING_SALARY",
          severity: "blocking",
          message: "No active salary structure or CTC configuration assigned.",
          correctionAction: "/admin/payroll/information",
        });
        blockedEmployeeIds.add(emp._id);
      }

      // Check 2: Missing Bank Account (Warning if payout mode allows cash/cheque, else error)
      const bank = bankMap.get(emp._id);
      if (!bank || !bank.accountNumber || !bank.ifscCode) {
        validationErrors.push({
          employeeId: emp._id,
          employeeName: empName,
          employeeCode: empCode,
          department: dept,
          category: "MISSING_BANK",
          severity: "warning",
          message:
            "Bank account or IFSC code is missing. Direct NEFT transfer will not be generated.",
          correctionAction: "/admin/employee/main/directory",
        });
      }

      // Check 3: Statutory Gap (Missing PAN)
      if (!emp.pan) {
        validationErrors.push({
          employeeId: emp._id,
          employeeName: empName,
          employeeCode: empCode,
          department: dept,
          category: "STATUTORY_GAP",
          severity: "warning",
          message:
            "Missing PAN card number. Standard 20% Section 206AA TDS rate may apply.",
          correctionAction: "/admin/employee/main/directory",
        });
      }

      // Check 4: Unresolved Attendance Exceptions
      if (unverifiedEmpIds.has(emp._id)) {
        validationErrors.push({
          employeeId: emp._id,
          employeeName: empName,
          employeeCode: empCode,
          department: dept,
          category: "UNRESOLVED_ATTENDANCE",
          severity: "warning",
          message: "Unresolved missing biometric swipes exist in this period.",
          correctionAction: "/admin/attendance/exceptions",
        });
      }
    }

    const totalErrors = validationErrors.filter(
      (v) => v.severity === "blocking",
    ).length;
    const totalWarnings = validationErrors.filter(
      (v) => v.severity === "warning",
    ).length;

    return {
      periodMonth: args.periodMonth,
      totalEmployees: employees.length,
      validInputsCount: inputs.filter((i) => i.status === "approved").length,
      pendingInputsCount: inputs.filter(
        (i) => i.status === "draft" || i.status === "pending_approval",
      ).length,
      validationErrorsCount: totalErrors,
      warningsCount: totalWarnings,
      blockedEmployeesCount: blockedEmployeeIds.size,
      items: validationErrors,
    };
  },
});

// ── 3. Module D: Governance Controls & Lock Enforcement ────────────────────────

export const getPayrollGovernanceState = query({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const control = await ctx.db
      .query("payrollControls")
      .withIndex("by_workspace_period", (q) =>
        q
          .eq("workspaceId", args.workspaceId)
          .eq("periodMonth", args.periodMonth),
      )
      .first();

    const run = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace_period", (q) =>
        q
          .eq("workspaceId", args.workspaceId)
          .eq("periodMonth", args.periodMonth),
      )
      .first();

    let lastUpdatedByName = "System";
    if (control?.lockedById) {
      const u = await ctx.db.get(control.lockedById);
      if (u) {
        lastUpdatedByName = (u as any).name ?? (u as any).email ?? "Admin";
      }
    }

    return {
      periodMonth: args.periodMonth,
      payrollStatus: run?.status ?? "draft",
      payrollInputsLocked: control?.payrollInputsLocked ?? false,
      payrollLocked: control?.payrollLocked ?? false,
      employeeViewReleased: control?.employeeViewReleased ?? false,
      itStatementReleased: control?.itStatementReleased ?? false,
      lastUpdatedBy: lastUpdatedByName,
      lastUpdatedAt: control?.updatedAt ?? Date.now(),
      runId: run?._id ?? null,
    };
  },
});

export const updatePayrollGovernanceControl = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(),
    field: v.union(
      v.literal("payrollInputsLocked"),
      v.literal("payrollLocked"),
      v.literal("employeeViewReleased"),
      v.literal("itStatementReleased"),
    ),
    value: v.boolean(),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    if (!args.reason.trim()) {
      throw new ConvexError(
        "An audit justification reason is required for governance state changes.",
      );
    }

    const now = Date.now();
    const existing = await ctx.db
      .query("payrollControls")
      .withIndex("by_workspace_period", (q) =>
        q
          .eq("workspaceId", args.workspaceId)
          .eq("periodMonth", args.periodMonth),
      )
      .first();

    let previousVal = false;
    if (existing) {
      previousVal = existing[args.field] ?? false;
      await ctx.db.patch(existing._id, {
        [args.field]: args.value,
        lockedById: userId,
        updatedAt: now,
      });
    } else {
      await ctx.db.insert("payrollControls", {
        workspaceId: args.workspaceId,
        periodMonth: args.periodMonth,
        payrollInputsLocked:
          args.field === "payrollInputsLocked" ? args.value : false,
        employeeViewReleased:
          args.field === "employeeViewReleased" ? args.value : false,
        itStatementReleased:
          args.field === "itStatementReleased" ? args.value : false,
        payrollLocked: args.field === "payrollLocked" ? args.value : false,
        lockedById: userId,
        updatedAt: now,
      });
    }

    const user = await ctx.db.get(userId);
    const eventName = args.value
      ? args.field === "payrollInputsLocked"
        ? "INPUT_LOCKED"
        : args.field === "payrollLocked"
          ? "PROCESSING_LOCKED"
          : "VIEW_RELEASED"
      : args.field === "payrollInputsLocked"
        ? "INPUT_UNLOCKED"
        : args.field === "payrollLocked"
          ? "PROCESSING_UNLOCKED"
          : "VIEW_HELD";

    await ctx.db.insert("payrollGovernanceAudit", {
      workspaceId: args.workspaceId,
      periodMonth: args.periodMonth,
      event: eventName,
      actorUserId: userId,
      actorName: user?.name ?? "Admin",
      reason: args.reason.trim(),
      previousState: String(previousVal),
      newState: String(args.value),
      timestamp: now,
    });

    await audit(
      ctx,
      args.workspaceId,
      userId,
      "payroll.governance_control_updated",
      {
        periodMonth: args.periodMonth,
        field: args.field,
        value: args.value,
        reason: args.reason.trim(),
      },
    );

    return { success: true };
  },
});

// ── 4. Module E: Verification Differences Engine ──────────────────────────────

export const getPayrollDifferences = query({
  args: {
    workspaceId: v.id("workspaces"),
    currentPeriod: v.string(), // "2026-11"
    previousPeriod: v.string(), // "2026-10"
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const currentRun = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace_period", (q) =>
        q
          .eq("workspaceId", args.workspaceId)
          .eq("periodMonth", args.currentPeriod),
      )
      .first();

    const prevRun = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace_period", (q) =>
        q
          .eq("workspaceId", args.workspaceId)
          .eq("periodMonth", args.previousPeriod),
      )
      .first();

    const currentItems = currentRun
      ? await ctx.db
          .query("payrollItems")
          .withIndex("by_run", (q) => q.eq("payrollRunId", currentRun._id))
          .collect()
      : [];

    const prevItems = prevRun
      ? await ctx.db
          .query("payrollItems")
          .withIndex("by_run", (q) => q.eq("payrollRunId", prevRun._id))
          .collect()
      : [];

    const prevMap = new Map(prevItems.map((i) => [i.employeeId, i]));

    const employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const empMap = new Map(employees.map((e) => [e._id, e]));

    const diffList: Array<{
      employeeId: string;
      employeeName: string;
      employeeCode: string;
      department: string;
      previousGross: number;
      currentGross: number;
      grossDiff: number;
      previousDeductions: number;
      currentDeductions: number;
      deductionDiff: number;
      previousNet: number;
      currentNet: number;
      netDiff: number;
      differenceReason: string;
    }> = [];

    let totalGrossDiff = 0;
    let totalDeductionDiff = 0;
    let totalNetDiff = 0;

    for (const curr of currentItems) {
      const prev = prevMap.get(curr.employeeId);
      const emp = empMap.get(curr.employeeId);
      const prevGross = prev?.grossSalary ?? 0;
      const prevDed =
        (prev?.totalCustomDeductions ?? 0) +
        (prev?.totalStatutoryDeductions ?? 0) +
        (prev?.lopDeduction ?? 0);
      const prevNet = prev?.netSalary ?? 0;

      const currDed =
        (curr.totalCustomDeductions ?? 0) +
        (curr.totalStatutoryDeductions ?? 0) +
        (curr.lopDeduction ?? 0);
      const gDiff = curr.grossSalary - prevGross;
      const dDiff = currDed - prevDed;
      const nDiff = curr.netSalary - prevNet;

      if (gDiff !== 0 || dDiff !== 0 || nDiff !== 0) {
        let reason = "Variable pay or statutory calculation update";
        if (!prev) reason = "New joiner in current period";
        else if (curr.lopDays !== (prev.lopDays ?? 0))
          reason = `LOP change (${prev.lopDays ?? 0}d -> ${curr.lopDays}d)`;
        else if (gDiff > 0)
          reason = `Salary revision / variable pay increment (+₹${gDiff})`;

        diffList.push({
          employeeId: curr.employeeId,
          employeeName: emp
            ? `${emp.firstName} ${emp.lastName}`.trim()
            : "Employee",
          employeeCode:
            emp?.employeeIdNumber ?? curr.employeeId.slice(-6).toUpperCase(),
          department: emp?.department ?? "General",
          previousGross: prevGross,
          currentGross: curr.grossSalary,
          grossDiff: gDiff,
          previousDeductions: prevDed,
          currentDeductions: currDed,
          deductionDiff: dDiff,
          previousNet: prevNet,
          currentNet: curr.netSalary,
          netDiff: nDiff,
          differenceReason: reason,
        });

        totalGrossDiff += gDiff;
        totalDeductionDiff += dDiff;
        totalNetDiff += nDiff;
      }
    }

    return {
      currentPeriod: args.currentPeriod,
      previousPeriod: args.previousPeriod,
      totalEmployeesWithDiff: diffList.length,
      totalGrossDiff,
      totalDeductionDiff,
      totalNetDiff,
      differences: diffList,
    };
  },
});

// ── 5. Module H: Immutable Governance Audit History ────────────────────────────

export const listPayrollGovernanceAudit = query({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    let logs = await ctx.db
      .query("payrollGovernanceAudit")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .order("desc")
      .collect();

    if (args.periodMonth && args.periodMonth !== "all") {
      logs = logs.filter((l) => l.periodMonth === args.periodMonth);
    }

    const employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const empMap = new Map(
      employees.map((e) => [e._id, `${e.firstName} ${e.lastName}`.trim()]),
    );

    return logs.map((l) => ({
      ...l,
      employeeName: l.employeeId ? empMap.get(l.employeeId) ?? null : null,
    }));
  },
});
