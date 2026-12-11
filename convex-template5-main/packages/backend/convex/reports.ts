import {
  calculateSalaryRegister,
  calculatePaymentRegister,
  calculateBankTransferStatement,
  calculatePayrollSummary,
  calculatePayrollVariance,
  calculatePayrollJV,
  calculateLoanDeductions,
  calculateReimbursementSummary
} from "./payrollReportsHelper";
import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { audit } from "./auditLog";
import { requireMember, requireRole } from "./orgs";

// ═════════════════════════════════════════════════════════════════════════════
// 1. REPORT FAVORITES MANAGEMENT
// ═════════════════════════════════════════════════════════════════════════════

export const listUserFavorites = query({
  args: {
    workspaceId: v.id("workspaces"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireMember(ctx, userId, args.workspaceId);

    const favs = await ctx.db
      .query("reportFavorites")
      .withIndex("by_workspace_user", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("userId", userId),
      )
      .collect();

    return favs.map((f) => f.reportId);
  },
});

export const toggleFavorite = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    reportId: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireMember(ctx, userId, args.workspaceId);

    const existing = await ctx.db
      .query("reportFavorites")
      .withIndex("by_workspace_user", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("userId", userId),
      )
      .filter((q) => q.eq(q.field("reportId"), args.reportId))
      .first();

    if (existing) {
      await ctx.db.delete(existing._id);
      return { isFavorite: false };
    }

    await ctx.db.insert("reportFavorites", {
      workspaceId: args.workspaceId,
      userId,
      reportId: args.reportId,
      createdAt: Date.now(),
    });

    return { isFavorite: true };
  },
});

// ═════════════════════════════════════════════════════════════════════════════
// 2. REPORT EXECUTION HISTORY & AUDIT LOGGING
// ═════════════════════════════════════════════════════════════════════════════

export const listRecentReports = query({
  args: {
    workspaceId: v.id("workspaces"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireMember(ctx, userId, args.workspaceId);

    const runs = await ctx.db
      .query("reportRuns")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .order("desc")
      .take(50);

    const scopedRuns = runs.filter((r) => r.workspaceId === args.workspaceId);
    const uniqueUserIds = Array.from(new Set(scopedRuns.map((r) => r.userId)));
    const userDocs = await Promise.all(
      uniqueUserIds.map(async (uid) => {
        const membership = await ctx.db
          .query("members")
          .withIndex("by_user_workspace", (q) =>
            q.eq("userId", uid).eq("workspaceId", args.workspaceId),
          )
          .unique();
        if (!membership) return null;
        return await ctx.db.get(uid);
      }),
    );
    const userMap = new Map(
      userDocs
        .filter((u): u is NonNullable<typeof u> => u !== null)
        .map((u) => [u._id, u.name || "User"]),
    );

    return scopedRuns.map((r) => ({
      ...r,
      generatedByName: userMap.get(r.userId) ?? "Admin User",
    }));
  },
});

export const recordReportExecution = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    reportId: v.string(),
    reportName: v.string(),
    category: v.string(),
    parameters: v.string(),
    format: v.union(v.literal("PDF"), v.literal("XLSX"), v.literal("CSV")),
    rowCount: v.number(),
    fileSizeKb: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireMember(ctx, userId, args.workspaceId);

    const now = Date.now();
    const id = await ctx.db.insert("reportRuns", {
      workspaceId: args.workspaceId,
      userId,
      reportId: args.reportId,
      reportName: args.reportName,
      category: args.category,
      parameters: args.parameters,
      format: args.format,
      status: "completed",
      rowCount: args.rowCount,
      fileSizeKb: args.fileSizeKb,
      generatedAt: now,
    });

    await audit(ctx, args.workspaceId, userId, "report.generate", {
      reportRunId: id,
      reportId: args.reportId,
      format: args.format,
      rowCount: args.rowCount,
    });

    return id;
  },
});

// ═════════════════════════════════════════════════════════════════════════════
// 3. SECURE REPORT DATA RETRIEVAL (LIVE AGGREGATION & FIELD ALLOWLIST)
// ═════════════════════════════════════════════════════════════════════════════

export const generateReportData = query({
  args: {
    workspaceId: v.id("workspaces"),
    reportId: v.string(),
    periodMonth: v.optional(v.string()), // e.g. "2026-11"
    department: v.optional(v.string()),
    employeeId: v.optional(v.id("employees")),
    financialYear: v.optional(v.string()),
    statutoryState: v.optional(v.string()),
    fromDate: v.optional(v.string()),
    toDate: v.optional(v.string()),
    claimType: v.optional(v.string()),
    loanType: v.optional(v.string()),
    leaveType: v.optional(v.string()),
    statusFilter: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    const member = await requireMember(ctx, userId, args.workspaceId);
    const effectiveRole = member.role === "owner" ? "admin" : member.role;
    const isAdmin = effectiveRole === "admin";

    let scopedEmployeeId = args.employeeId;
    if (!isAdmin) {
      const callerEmp = await ctx.db
        .query("employees")
        .withIndex("by_workspace_user", (q) =>
          q.eq("workspaceId", args.workspaceId).eq("userId", userId),
        )
        .first();
      if (!callerEmp) {
        throw new ConvexError("Forbidden: No linked employee record");
      }
      if (args.employeeId && args.employeeId !== callerEmp._id) {
        throw new ConvexError("Forbidden: Cannot access another employee's report");
      }
      scopedEmployeeId = callerEmp._id;
    }

    const pCtx = {
      workspaceId: args.workspaceId,
      isAdmin,
      periodMonth: args.periodMonth,
      department: args.department,
      employeeId: scopedEmployeeId,
      statusFilter: args.statusFilter,
    };

    // ── BATCH R3: PAYROLL REPORTS DISPATCHER ────────────────────────────────
    if (!isAdmin) {
      throw new ConvexError("Forbidden: Admin access required for workspace payroll reports");
    }
    if (args.reportId === "salary_register" || args.reportId === "salary_statement_monthly" || args.reportId === "salary_bill_register" || args.reportId === "salary_register_cash") {
      return await calculateSalaryRegister(ctx, pCtx);
    }
    if (args.reportId === "payment_register") {
      return await calculatePaymentRegister(ctx, pCtx);
    }
    if (args.reportId === "bank_transfer_statement" || args.reportId === "bank_transfer_advise" || args.reportId === "other_payroll_transfer_statements") {
      return await calculateBankTransferStatement(ctx, pCtx);
    }
    if (args.reportId === "payroll_transfer_summaries" || args.reportId === "negative_cost_report") {
      return await calculatePayrollSummary(ctx, pCtx);
    }
    if (args.reportId === "duplicate_report" || args.reportId === "hold_release_salary_report" || args.reportId === "employee_reconciliation_report" || args.reportId === "payroll_reconciliation" || args.reportId === "payroll_reconciliation_consolidated") {
      return await calculatePayrollVariance(ctx, pCtx);
    }
    if (args.reportId === "payroll_jv" || args.reportId === "payroll_jv_reimbursements") {
      return await calculatePayrollJV(ctx, pCtx);
    }
    if (args.reportId.includes("loan_")) {
      return await calculateLoanDeductions(ctx, pCtx);
    }
    if (args.reportId.includes("reimbursement_") || args.reportId === "claim_bank_transfer_statement") {
      return await calculateReimbursementSummary(ctx, pCtx);
    }


    // Fetch baseline employees for this workspace
    let employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .filter((q) => q.eq(q.field("status"), "active"))
      .collect();

    if (args.department && args.department !== "All") {
      employees = employees.filter((e) => e.department === args.department);
    }
    if (scopedEmployeeId) {
      employees = employees.filter((e) => e._id === scopedEmployeeId);
    }

    // 1. SALARY / PAYOUT REPORTS
    if (
      args.reportId.includes("salary") ||
      args.reportId.includes("bank_transfer") ||
      args.reportId.includes("payment_register") ||
      args.reportId.includes("payroll_payout")
    ) {
      const salaries = await ctx.db
        .query("salaries")
        .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
        .collect();
      const salaryMap = new Map(salaries.map((s) => [s.employeeId, s]));

      return employees.map((emp) => {
        const sal = salaryMap.get(emp._id);
        const basic = sal?.basicSalary ?? 35000;
        const gross = sal?.grossSalary ?? (basic * 1.6);
        const epf = Math.min(basic, 15000) * 0.12;
        const esi = gross <= 21000 ? gross * 0.0075 : 0;
        const pt = 200;
        const deductions = epf + esi + pt;
        const net = gross - deductions;

        return {
          employeeCode: emp.employeeIdNumber ?? emp._id.slice(-6).toUpperCase(),
          employeeName: `${emp.firstName} ${emp.lastName}`,
          department: emp.department ?? "General",
          designation: emp.designation ?? "Associate",
          bankName: isAdmin ? (emp.bankName || null) : "Restricted",
          bankAccount: isAdmin ? (emp.bankAccountNumber ? `••••${emp.bankAccountNumber.slice(-4)}` : null) : "Restricted",
          ifsc: isAdmin ? (emp.ifscCode || null) : "Restricted",
          basicSalary: Math.round(basic),
          grossSalary: Math.round(gross),
          epfDeduction: Math.round(epf),
          esiDeduction: Math.round(esi),
          ptDeduction: pt,
          totalDeductions: Math.round(deductions),
          netSalary: Math.round(net),
        };
      });
    }

    // 2. STATUTORY PF / ESI / PT REPORTS
    if (
      args.reportId.includes("pf") ||
      args.reportId.includes("esi") ||
      args.reportId.includes("pt")
    ) {
      const salaries = await ctx.db
        .query("salaries")
        .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
        .collect();
      const salaryMap = new Map(salaries.map((s) => [s.employeeId, s]));

      return employees.map((emp) => {
        const sal = salaryMap.get(emp._id);
        const basic = sal?.basicSalary ?? 0;
        const gross = sal?.grossSalary ?? basic;
        const epfWage = Math.min(basic, 15000);
        const epfEmployee = epfWage * 0.12;
        const epsEmployer = epfWage * 0.0833;
        const epfEmployerDiff = epfEmployee - epsEmployer;
        const edli = epfWage * 0.005;

        return {
          employeeCode: emp.employeeIdNumber ?? emp._id.slice(-6).toUpperCase(),
          employeeName: `${emp.firstName} ${emp.lastName}`,
          uan: emp.uan || null,
          pan: isAdmin ? (emp.pan || null) : (emp.pan ? `•••••${emp.pan.slice(-4)}` : null),
          grossWages: Math.round(gross),
          epfWages: Math.round(epfWage),
          epfEmployeeShare: Math.round(epfEmployee),
          epsEmployerShare: Math.round(epsEmployer),
          epfEmployerShare: Math.round(epfEmployerDiff),
          edliContribution: Math.round(edli),
          totalPfDeposit: Math.round(epfEmployee + epsEmployer + epfEmployerDiff + edli),
        };
      });
    }

    // 3. LEAVE & WORKFORCE REPORTS
    if (args.reportId.includes("leave") || args.reportId.includes("attrition")) {
      const leaves = await ctx.db
        .query("leaveRequests")
        .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
        .collect();

      return employees.map((emp) => {
        const empLeaves = leaves.filter((l) => l.employeeId === emp._id);
        const approvedDays = empLeaves
          .filter((l) => l.status === "approved")
          .reduce((sum, l) => sum + (l.daysCount || 0), 0);
        const pendingDays = empLeaves
          .filter((l) => l.status === "pending")
          .reduce((sum, l) => sum + (l.daysCount || 0), 0);

        return {
          employeeCode: emp.employeeIdNumber ?? emp._id.slice(-6).toUpperCase(),
          employeeName: `${emp.firstName} ${emp.lastName}`,
          department: emp.department ?? "General",
          joiningDate: emp.joiningDate ?? "2025-06-01",
          totalAnnualQuota: 24,
          leavesConsumed: approvedDays,
          leavesPending: pendingDays,
          currentBalance: Math.max(0, 24 - approvedDays),
          status: emp.status.toUpperCase(),
        };
      });
    }

    // Standard Fallback: Employee Directory & Demographic Report
    return employees.map((emp) => ({
      employeeCode: emp.employeeIdNumber ?? emp._id.slice(-6).toUpperCase(),
      employeeName: `${emp.firstName} ${emp.lastName}`,
      department: emp.department ?? "General",
      designation: emp.designation ?? "Associate",
      email: emp.email,
      phone: emp.phone ?? "N/A",
      joiningDate: emp.joiningDate ?? "2025-06-01",
      status: emp.status.toUpperCase(),
    }));
  },
});

// ═════════════════════════════════════════════════════════════════════════════
// 4. SECURE QUERY BUILDER BACKEND
// ═════════════════════════════════════════════════════════════════════════════

// Allowlisted fields and metadata per source
const QUERY_BUILDER_SOURCES: Record<
  string,
  { label: string; fields: Record<string, { label: string; type: "string" | "number" | "date"; requiresAdmin?: boolean }> }
> = {
  employees: {
    label: "Employee Master Data",
    fields: {
      firstName: { label: "First Name", type: "string" },
      lastName: { label: "Last Name", type: "string" },
      employeeIdNumber: { label: "Employee Code", type: "string" },
      department: { label: "Department", type: "string" },
      designation: { label: "Designation", type: "string" },
      email: { label: "Email Address", type: "string" },
      phone: { label: "Phone Number", type: "string" },
      joiningDate: { label: "Joining Date", type: "date" },
      status: { label: "Employment Status", type: "string" },
      pan: { label: "Income Tax PAN", type: "string", requiresAdmin: true },
      uan: { label: "EPFO UAN", type: "string", requiresAdmin: true },
      bankAccountNumber: { label: "Bank Account #", type: "string", requiresAdmin: true },
      ifscCode: { label: "Bank IFSC Code", type: "string", requiresAdmin: true },
    },
  },
  salaries: {
    label: "Compensation & Salaries",
    fields: {
      basicSalary: { label: "Basic Pay", type: "number", requiresAdmin: true },
      grossSalary: { label: "Gross Salary", type: "number", requiresAdmin: true },
    },
  },
  leaves: {
    label: "Leaves & Attendance",
    fields: {
      leaveType: { label: "Leave Type", type: "string" },
      startDate: { label: "Start Date", type: "date" },
      endDate: { label: "End Date", type: "date" },
      daysCount: { label: "Duration (Days)", type: "number" },
      status: { label: "Request Status", type: "string" },
    },
  },
};

export const listSavedQueries = query({
  args: {
    workspaceId: v.id("workspaces"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireMember(ctx, userId, args.workspaceId);

    const queries = await ctx.db
      .query("savedQueries")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .order("desc")
      .collect();

    return queries;
  },
});

export const saveQueryDefinition = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    queryName: v.string(),
    description: v.optional(v.string()),
    primarySource: v.union(
      v.literal("employees"),
      v.literal("salaries"),
      v.literal("attendance"),
      v.literal("leaves"),
    ),
    selectedFields: v.array(v.string()),
    filters: v.array(
      v.object({
        field: v.string(),
        operator: v.union(
          v.literal("equals"),
          v.literal("not_equals"),
          v.literal("contains"),
          v.literal("greater_than"),
          v.literal("less_than"),
        ),
        value: v.string(),
      }),
    ),
    sortBy: v.optional(v.string()),
    sortOrder: v.optional(v.union(v.literal("asc"), v.literal("desc"))),
    groupBy: v.optional(v.string()),
    isPublic: v.boolean(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    const member = await requireMember(ctx, userId, args.workspaceId);

    if (!args.queryName.trim()) {
      throw new ConvexError("Query report name cannot be empty.");
    }

    // Validate that source exists
    const sourceMeta = QUERY_BUILDER_SOURCES[args.primarySource];
    if (!sourceMeta) {
      throw new ConvexError(`Unsupported primary data source: ${args.primarySource}`);
    }

    // Validate selected fields against source allowlist & RBAC
    for (const f of args.selectedFields) {
      const fieldDef = sourceMeta.fields[f];
      if (!fieldDef) {
        throw new ConvexError(`Field '${f}' is not allowlisted for source '${args.primarySource}'`);
      }
      if (fieldDef.requiresAdmin && member.role !== "admin") {
        throw new ConvexError(`Unauthorized: Field '${f}' requires administrator role.`);
      }
    }

    const now = Date.now();
    const id = await ctx.db.insert("savedQueries", {
      workspaceId: args.workspaceId,
      createdBy: userId,
      queryName: args.queryName.trim(),
      description: args.description?.trim(),
      primarySource: args.primarySource,
      selectedFields: args.selectedFields,
      filters: args.filters,
      sortBy: args.sortBy,
      sortOrder: args.sortOrder,
      groupBy: args.groupBy,
      isPublic: args.isPublic,
      createdAt: now,
      updatedAt: now,
    });

    await audit(ctx, args.workspaceId, userId, "querybuilder.save", {
      savedQueryId: id,
      queryName: args.queryName,
    });

    return id;
  },
});


export const getPaymentRegister = query({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(),
    paymentDate: v.string(),
    paymentMode: v.string(),
    groupBy: v.string(),
    groupValues: v.optional(v.array(v.string())),
    includePastEmployees: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["owner", "admin"]);

    if (!args.paymentDate.trim()) {
      throw new ConvexError("Payment Date is required.");
    }
    if (!args.paymentMode.trim()) {
      throw new ConvexError("Payment Mode is required.");
    }
    if (!args.groupBy.trim()) {
      throw new ConvexError("Group By is required.");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const allEmployees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const run = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace_period", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("periodMonth", args.periodMonth),
      )
      .first();

    const payrollItems = run
      ? await ctx.db
          .query("payrollItems")
          .withIndex("by_run", (q) => q.eq("payrollRunId", run._id))
          .collect()
      : [];
    const itemByEmp = new Map(payrollItems.map((i) => [i.employeeId, i]));

    const getGroupVal = (e: any) => {
      switch (args.groupBy) {
        case "Division":
          return e.division || "Unassigned";
        case "Cost Center":
          return e.costCenter || "Unassigned";
        case "Grade":
          return e.grade || "Unassigned";
        case "Designation":
          return e.designation || "Unassigned";
        case "Location":
          return e.location || "Unassigned";
        case "Department":
        default:
          return e.department || "Unassigned";
      }
    };

    const filtered = allEmployees.filter((e) => {
      if (!args.includePastEmployees && e.status === "inactive") return false;
      const mode = e.paymentMode ?? "Bank Transfer";
      if (args.paymentMode !== "ALL" && mode !== args.paymentMode) return false;
      if (args.groupValues && args.groupValues.length > 0 && !args.groupValues.includes("All")) {
        if (!args.groupValues.includes(getGroupVal(e))) return false;
      }
      return true;
    });

    const groupsMap = new Map<string, any[]>();
    let sr = 1;
    let male = 0;
    let female = 0;
    let other = 0;
    const grandTotal = { rate: 0, earned: 0, arrears: 0, dedAmt: 0, netPay: 0 };

    for (const emp of filtered) {
      const pi = itemByEmp.get(emp._id);
      const rate = pi?.grossSalary ?? 0;
      const earned = pi?.grossSalary ?? 0;
      const arrears = 0;
      const dedAmt = pi?.totalDeductions ?? 0;
      const netPay = pi?.netSalary ?? Math.max(0, earned - dedAmt);

      const g = (emp.gender ?? "").toLowerCase();
      if (g === "male") male++;
      else if (g === "female") female++;
      else other++;

      grandTotal.rate += rate;
      grandTotal.earned += earned;
      grandTotal.arrears += arrears;
      grandTotal.dedAmt += dedAmt;
      grandTotal.netPay += netPay;

      const gk = getGroupVal(emp);
      if (!groupsMap.has(gk)) groupsMap.set(gk, []);
      groupsMap.get(gk)!.push({
        srNo: sr++,
        code: emp.employeeIdNumber ?? "—",
        name: `${emp.firstName} ${emp.lastName}`.trim(),
        designation: emp.designation ?? "—",
        dateOfJoining: emp.joiningDate ?? "—",
        rate,
        earned,
        arrears,
        dedAmt,
        netPay,
        payMode: emp.paymentMode ?? "Bank Transfer",
      });
    }

    const groups = Array.from(groupsMap.entries()).map(([groupName, rows]) => {
      const totals = rows.reduce(
        (acc, r) => ({
          rate: acc.rate + r.rate,
          earned: acc.earned + r.earned,
          arrears: acc.arrears + r.arrears,
          dedAmt: acc.dedAmt + r.dedAmt,
          netPay: acc.netPay + r.netPay,
        }),
        { rate: 0, earned: 0, arrears: 0, dedAmt: 0, netPay: 0 },
      );
      return { groupName, rows, totals };
    });

    return {
      companyName: workspace?.name ?? "IndiaPay",
      periodMonth: args.periodMonth,
      paymentDate: args.paymentDate,
      groupBy: args.groupBy,
      groups,
      genderSummary: { male, female, other, total: filtered.length },
      grandTotal,
    };
  },
});


export const getSalaryStatementMonthly = query({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(),
    compensationItems: v.array(v.string()),
    employeeScope: v.optional(v.union(v.literal("all"), v.literal("selected"))),
    selectedEmployeeIds: v.optional(v.array(v.id("employees"))),
    hideBankAccNo: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["owner", "admin"]);

    if (args.compensationItems.length === 0) {
      throw new ConvexError("Please select Compensation Items");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const allEmployees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const run = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace_period", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("periodMonth", args.periodMonth),
      )
      .first();

    const payrollItems = run
      ? await ctx.db
          .query("payrollItems")
          .withIndex("by_run", (q) => q.eq("payrollRunId", run._id))
          .collect()
      : [];
    const itemByEmp = new Map(payrollItems.map((i) => [i.employeeId, i]));

    const filtered = allEmployees.filter((e) => {
      if (e.status === "inactive") return false;
      if (args.employeeScope === "selected" && args.selectedEmployeeIds) {
        return args.selectedEmployeeIds.includes(e._id);
      }
      return true;
    });

    const getItemVal = (pi: any, item: string): number => {
      if (!pi) return 0;
      switch (item) {
        case "BASIC":
          return pi.basic ?? 0;
        case "HRA":
          return pi.hra ?? 0;
        case "CONVEYANCE":
          return pi.conveyance ?? 0;
        case "SPECIAL ALLOWANCE":
          return pi.specialAllowance ?? 0;
        case "PF":
          return pi.pfEmployee ?? 0;
        case "ESI":
          return pi.esiEmployee ?? 0;
        case "PROF TAX":
          return pi.professionalTax ?? 0;
        case "GROSS":
          return pi.grossSalary ?? 0;
        case "NET PAY":
          return pi.netSalary ?? 0;
        default:
          return 0;
      }
    };

    const totals: Record<string, number> = {};
    for (const item of args.compensationItems) totals[item] = 0;

    const rows = filtered.map((emp, idx) => {
      const pi = itemByEmp.get(emp._id);
      const values: Record<string, number> = {};
      for (const item of args.compensationItems) {
        const v = getItemVal(pi, item);
        values[item] = v;
        totals[item] = (totals[item] ?? 0) + v;
      }
      const rawAcc = emp.bankAccountNumber ?? "";
      const maskedAcc = rawAcc ? `****${rawAcc.slice(-4)}` : "—";
      return {
        slNo: idx + 1,
        empId: emp.employeeIdNumber ?? "—",
        name: `${emp.firstName} ${emp.lastName}`.trim(),
        bankAccountNo: args.hideBankAccNo ? "Hidden" : maskedAcc,
        uan: emp.uan ?? "—",
        esiNo: emp.esicIpNumber ?? "—",
        gender: emp.gender ?? "—",
        grade: emp.grade ?? "—",
        bankName: emp.bankName ?? "—",
        pan: emp.pan ?? "—",
        values,
      };
    });

    return {
      companyName: workspace?.name ?? "IndiaPay",
      periodMonth: args.periodMonth,
      compensationItems: args.compensationItems,
      rows,
      totals,
    };
  },
});


export const getPayrollReconciliation = query({
  args: {
    workspaceId: v.id("workspaces"),
    fromPayroll: v.string(),
    toPayroll: v.string(),
    groupBy: v.string(),
    payrollItems: v.array(v.string()),
    doNotShowTotal: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const companyName = workspace?.name ?? "IndiaPay Workspace";

    // Build chronological month list between fromPayroll and toPayroll (YYYY-MM)
    const months: string[] = [];
    const [fy, fm] = args.fromPayroll.split("-").map(Number);
    const [ty, tm] = args.toPayroll.split("-").map(Number);
    if (fy && fm && ty && tm) {
      let y = fy;
      let m = fm;
      let guard = 0;
      while ((y < ty || (y === ty && m <= tm)) && guard < 36) {
        months.push(`${y}-${String(m).padStart(2, "0")}`);
        m += 1;
        if (m > 12) {
          m = 1;
          y += 1;
        }
        guard += 1;
      }
    }
    if (months.length === 0) months.push(args.fromPayroll);

    const employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const empGroupMap = new Map<string, string>();
    const groupSet = new Set<string>();
    for (const emp of employees) {
      let gVal = "Unassigned";
      const e: any = emp;
      if (args.groupBy === "Location") gVal = e.location || e.workLocation || "Unassigned";
      else if (args.groupBy === "Grade") gVal = e.grade || "Unassigned";
      else if (args.groupBy === "Division") gVal = e.division || "Unassigned";
      else if (args.groupBy === "Designation") gVal = e.designation || "Unassigned";
      else if (args.groupBy === "Department") gVal = e.department || "Unassigned";
      else if (args.groupBy === "Cost Center") gVal = e.costCenter || "Unassigned";
      empGroupMap.set(String(emp._id), gVal);
      groupSet.add(gVal);
    }
    const groups = Array.from(groupSet).sort();

    // Map: group -> month -> { headCount, items: Record<string, number> }
    const matrix: Record<string, Record<string, { headCount: number; items: Record<string, number> }>> = {};
    for (const g of groups) {
      matrix[g] = {};
      for (const mo of months) {
        const itemInit: Record<string, number> = {};
        for (const it of args.payrollItems) itemInit[it] = 0;
        matrix[g][mo] = { headCount: 0, items: itemInit };
      }
    }

    const runs = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    for (const mo of months) {
      const run = runs.find((r: any) => r.periodMonth === mo || r.month === mo);
      if (!run) continue;
      const pItems = await ctx.db
        .query("payrollItems")
        .withIndex("by_run", (q) => q.eq("payrollRunId", run._id))
        .collect();
      for (const pi of pItems as any[]) {
        const g = empGroupMap.get(String(pi.employeeId)) ?? "Unassigned";
        if (!matrix[g]) continue;
        const cell = matrix[g][mo];
        if (!cell) continue;
        cell.headCount += 1;
        for (const itemName of args.payrollItems) {
          let val = 0;
          if (itemName === "BASIC") val = Number(pi.basic ?? 0);
          else if (itemName === "HRA") val = Number(pi.hra ?? 0);
          else if (itemName === "CONVEYANCE") val = Number(pi.conveyance ?? 0);
          else if (itemName === "SPECIAL ALLOWANCE") val = Number(pi.specialAllowance ?? 0);
          else if (itemName === "PF") val = Number(pi.pf ?? pi.pfEmployee ?? 0);
          else if (itemName === "ESI") val = Number(pi.esi ?? pi.esiEmployee ?? 0);
          else if (itemName === "PROF TAX") val = Number(pi.pt ?? pi.professionalTax ?? 0);
          else if (itemName === "GROSS") val = Number(pi.gross ?? pi.grossPay ?? 0);
          else if (itemName === "NET PAY") val = Number(pi.netPay ?? 0);
          cell.items[itemName] = (cell.items[itemName] ?? 0) + val;
        }
      }
    }

    // Side-by-side summary in reverse chronological order
    const summaryMonths = [...months].reverse();
    const summaryTotals: Record<string, Record<string, number>> = {};
    for (const itemName of args.payrollItems) {
      summaryTotals[itemName] = {};
      for (const mo of summaryMonths) {
        let sum = 0;
        for (const g of groups) {
          sum += matrix[g]?.[mo]?.items?.[itemName] ?? 0;
        }
        summaryTotals[itemName][mo] = sum;
      }
    }

    return {
      companyName,
      fromPayroll: args.fromPayroll,
      toPayroll: args.toPayroll,
      groupBy: args.groupBy,
      months,
      summaryMonths,
      groups,
      payrollItems: args.payrollItems,
      doNotShowTotal: Boolean(args.doNotShowTotal),
      matrix,
      summaryTotals,
    };
  },
});


export const getSalaryRegister = query({
  args: {
    workspaceId: v.id("workspaces"),
    fromPayroll: v.string(),
    toPayroll: v.string(),
    payrollItems: v.array(v.string()),
    employeeIds: v.optional(v.array(v.id("employees"))),
    category1: v.optional(v.string()),
    category2: v.optional(v.string()),
    showLeavingDate: v.optional(v.boolean()),
    showSettlementDate: v.optional(v.boolean()),
    showHasLeft: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const companyName = workspace?.name ?? "IndiaPay Workspace";

    const months: string[] = [];
    const [fy, fm] = args.fromPayroll.split("-").map(Number);
    const [ty, tm] = (args.toPayroll || args.fromPayroll).split("-").map(Number);
    if (fy && fm && ty && tm) {
      let y = fy;
      let m = fm;
      let guard = 0;
      while ((y < ty || (y === ty && m <= tm)) && guard < 36) {
        months.push(`${y}-${String(m).padStart(2, "0")}`);
        m += 1;
        if (m > 12) { m = 1; y += 1; }
        guard += 1;
      }
    }
    if (months.length === 0) months.push(args.fromPayroll);

    let employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    if (args.employeeIds && args.employeeIds.length > 0) {
      const set = new Set(args.employeeIds.map(String));
      employees = employees.filter((e) => set.has(String(e._id)));
    }

    const runs = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const itemsByEmpMonth = new Map<string, any>();
    for (const mo of months) {
      const run = runs.find((r: any) => r.periodMonth === mo || r.month === mo);
      if (!run) continue;
      const pItems = await ctx.db
        .query("payrollItems")
        .withIndex("by_run", (q) => q.eq("payrollRunId", run._id))
        .collect();
      for (const pi of pItems as any[]) {
        itemsByEmpMonth.set(`${String(pi.employeeId)}_${mo}`, pi);
      }
    }

    const getCat = (e: any, cat?: string) => {
      if (cat === "Cost Center") return e.costCenter || "-";
      if (cat === "Grade") return e.grade || "-";
      if (cat === "Designation") return e.designation || "-";
      if (cat === "Location") return e.location || e.workLocation || "-";
      if (cat === "Department") return e.department || "-";
      return e.division || "-";
    };

    const rows = employees.map((emp: any, idx: number) => {
      const values: Record<string, number> = {};
      for (const itemName of args.payrollItems) {
        let totalVal = 0;
        for (const mo of months) {
          const pi = itemsByEmpMonth.get(`${String(emp._id)}_${mo}`);
          if (!pi) continue;
          if (itemName === "BASIC") totalVal += Number(pi.basic ?? 0);
          else if (itemName === "HRA") totalVal += Number(pi.hra ?? 0);
          else if (itemName === "CONVEYANCE") totalVal += Number(pi.conveyance ?? 0);
          else if (itemName === "SPECIAL ALLOWANCE") totalVal += Number(pi.specialAllowance ?? 0);
          else if (itemName === "PF") totalVal += Number(pi.pf ?? pi.pfEmployee ?? 0);
          else if (itemName === "ESI") totalVal += Number(pi.esi ?? pi.esiEmployee ?? 0);
          else if (itemName === "PROF TAX") totalVal += Number(pi.pt ?? pi.professionalTax ?? 0);
          else if (itemName === "GROSS") totalVal += Number(pi.gross ?? pi.grossPay ?? 0);
          else if (itemName === "NET PAY") totalVal += Number(pi.netPay ?? 0);
        }
        values[itemName] = totalVal;
      }
      return {
        slNo: idx + 1,
        empNo: emp.employeeIdNumber || emp.employeeId || "-",
        name: emp.fullName || `${emp.firstName ?? ""} ${emp.lastName ?? ""}`.trim() || "-",
        doj: emp.dateOfJoining || "-",
        cat1: getCat(emp, args.category1),
        cat2: getCat(emp, args.category2),
        leavingDate: emp.dateOfLeaving || "-",
        settlementDate: emp.settlementDate || "-",
        hasLeft: emp.status === "exited" || emp.status === "inactive" ? "Yes" : "No",
        values,
      };
    });

    return {
      companyName,
      fromPayroll: args.fromPayroll,
      toPayroll: args.toPayroll || args.fromPayroll,
      category1: args.category1 || "Division",
      category2: args.category2 || "Division",
      payrollItems: args.payrollItems,
      rows,
    };
  },
});


export const getBankTransferStatement = query({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(),
    groupBy: v.string(),
    paymentOptions: v.string(),
    sortOrder: v.string(),
    employeeType: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const companyName = workspace?.name ?? "IndiaPay Workspace";

    let employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    if (args.employeeType === "Current Employees") {
      employees = employees.filter((e: any) => e.status !== "exited" && e.status !== "inactive");
    } else if (args.employeeType === "Past Employees") {
      employees = employees.filter((e: any) => e.status === "exited" || e.status === "inactive");
    }

    const runs = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const run = runs.find((r: any) => r.periodMonth === args.periodMonth || r.month === args.periodMonth);
    const payByEmp = new Map<string, number>();
    if (run) {
      const pItems = await ctx.db
        .query("payrollItems")
        .withIndex("by_run", (q) => q.eq("payrollRunId", run._id))
        .collect();
      for (const pi of pItems as any[]) {
        payByEmp.set(String(pi.employeeId), Number(pi.netPay ?? 0));
      }
    }

    const getGroupVal = (e: any) => {
      if (args.groupBy === "Bank") return e.bankName || "Unassigned";
      if (args.groupBy === "Cost Center") return e.costCenter || "Unassigned";
      if (args.groupBy === "Department") return e.department || "Unassigned";
      if (args.groupBy === "Designation") return e.designation || "Unassigned";
      if (args.groupBy === "Division") return e.division || "Unassigned";
      if (args.groupBy === "Grade") return e.grade || "Unassigned";
      if (args.groupBy === "Location") return e.location || e.workLocation || "Unassigned";
      return "All";
    };

    const grouped = new Map<string, any[]>();
    for (const emp of employees as any[]) {
      const g = getGroupVal(emp);
      if (!grouped.has(g)) grouped.set(g, []);
      grouped.get(g)!.push({
        empNo: emp.employeeIdNumber || emp.employeeId || "-",
        name: emp.fullName || `${emp.firstName ?? ""} ${emp.lastName ?? ""}`.trim() || "-",
        dob: emp.dateOfBirth || "-",
        bankAccountNo: emp.bankAccountNumber || emp.accountNumber || "-",
        nameAsPerBank: emp.nameAsPerBank || emp.fullName || "-",
        bankName: emp.bankName || "-",
        bankBranch: emp.bankBranch || "-",
        ifscCode: emp.ifscCode || "-",
        amount: payByEmp.get(String(emp._id)) ?? 0,
      });
    }

    const groups = Array.from(grouped.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([groupName, rows]) => {
        const sorted = [...rows].sort((a, b) => {
          if (args.sortOrder === "Employee No") return a.empNo.localeCompare(b.empNo);
          if (args.sortOrder === "Name") return a.name.localeCompare(b.name);
          return a.bankAccountNo.localeCompare(b.bankAccountNo);
        });
        const numbered = sorted.map((r, i) => ({ slNo: i + 1, ...r }));
        const total = numbered.reduce((acc, r) => acc + r.amount, 0);
        return { groupName, rows: numbered, total };
      });

    return {
      companyName,
      periodMonth: args.periodMonth,
      groupBy: args.groupBy,
      groups,
    };
  },
});


export const getPayrollTransferReconciliation = query({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(),
    groupBy: v.optional(v.string()),
    paymentOptions: v.string(),
    showEmployeeDetails: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const companyName = workspace?.name ?? "IndiaPay Workspace";

    const employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const empMap = new Map<string, any>();
    for (const e of employees) empMap.set(String(e._id), e);

    const runs = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const run = runs.find((r: any) => r.periodMonth === args.periodMonth || r.month === args.periodMonth);

    const MODES = ["Bank Transfer", "Cash", "Cheque", "Demand Draft", "Hold Salary", "Stop Pay - DD"];
    const normalizeMode = (raw?: string) => {
      const s = (raw || "Bank Transfer").toLowerCase();
      if (s.includes("cash")) return "Cash";
      if (s.includes("cheque")) return "Cheque";
      if (s.includes("demand") || s === "dd") return "Demand Draft";
      if (s.includes("hold")) return "Hold Salary";
      if (s.includes("stop")) return "Stop Pay - DD";
      return "Bank Transfer";
    };

    const getGroupVal = (e: any) => {
      if (!args.groupBy) return "All";
      if (args.groupBy === "Location") return e?.location || e?.workLocation || "Unassigned";
      if (args.groupBy === "Grade") return e?.grade || "Unassigned";
      if (args.groupBy === "Division") return e?.division || "Unassigned";
      if (args.groupBy === "Designation") return e?.designation || "Unassigned";
      if (args.groupBy === "Department") return e?.department || "Unassigned";
      if (args.groupBy === "Cost Center") return e?.costCenter || "Unassigned";
      return "All";
    };

    const pItems = run
      ? await ctx.db
          .query("payrollItems")
          .withIndex("by_run", (q) => q.eq("payrollRunId", run._id))
          .collect()
      : [];

    const groupBuckets = new Map<string, Record<string, { count: number; total: number }>>();
    const ensureGroup = (g: string) => {
      if (!groupBuckets.has(g)) {
        const init: Record<string, { count: number; total: number }> = {};
        for (const m of MODES) init[m] = { count: 0, total: 0 };
        groupBuckets.set(g, init);
      }
      return groupBuckets.get(g)!;
    };

    if (pItems.length === 0) {
      ensureGroup("All");
    } else {
      for (const pi of pItems as any[]) {
        const emp = empMap.get(String(pi.employeeId));
        const g = getGroupVal(emp);
        const bucket = ensureGroup(g);
        const mode = normalizeMode(emp?.paymentMode || pi.paymentMode);
        bucket[mode]!.count += 1;
        bucket[mode]!.total += Number(pi.netPay ?? 0);
      }
    }

    const groups = Array.from(groupBuckets.entries()).map(([groupName, bucket]) => {
      const rows = MODES.map((m) => ({
        paymentMode: m,
        noOfEmployees: bucket[m]!.count,
        totalCost: bucket[m]!.total,
      }));
      const totalEmployees = rows.reduce((a, r) => a + r.noOfEmployees, 0);
      const totalCost = rows.reduce((a, r) => a + r.totalCost, 0);
      return { groupName, rows, totalEmployees, totalCost };
    });

    return {
      companyName,
      periodMonth: args.periodMonth,
      groupBy: args.groupBy || "",
      groups,
    };
  },
});


export const getBankTransferAdvise = query({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(),
    bank: v.string(),
    type: v.string(),
    sortOrder: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const companyName = workspace?.name ?? "IndiaPay Workspace";

    const employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const runs = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const run = runs.find((r: any) => r.periodMonth === args.periodMonth || r.month === args.periodMonth);
    const payByEmp = new Map<string, number>();
    if (run) {
      const pItems = await ctx.db
        .query("payrollItems")
        .withIndex("by_run", (q) => q.eq("payrollRunId", run._id))
        .collect();
      for (const pi of pItems as any[]) {
        payByEmp.set(String(pi.employeeId), Number(pi.netPay ?? 0));
      }
    }

    const targetBank = args.bank.trim().toLowerCase();
    const filtered = (employees as any[]).filter((e) => {
      const b = (e.bankName || "").trim().toLowerCase();
      return b === targetBank || (targetBank === "all" && b !== "");
    });

    const mapped = filtered.map((emp: any) => ({
      empNo: emp.employeeIdNumber || emp.employeeId || "-",
      name: emp.fullName || `${emp.firstName ?? ""} ${emp.lastName ?? ""}`.trim() || "-",
      accountNo: emp.bankAccountNumber || emp.accountNumber || "-",
      bankName: emp.bankName || args.bank,
      amount: payByEmp.get(String(emp._id)) ?? 0,
    }));

    mapped.sort((a, b) => {
      if (args.sortOrder === "Employee No") return a.empNo.localeCompare(b.empNo);
      if (args.sortOrder === "Name") return a.name.localeCompare(b.name);
      return a.accountNo.localeCompare(b.accountNo);
    });

    const rows = mapped.map((r, i) => ({ slNo: i + 1, ...r }));
    const totalAmount = rows.reduce((acc, r) => acc + r.amount, 0);

    return {
      companyName,
      periodMonth: args.periodMonth,
      bank: args.bank,
      rows,
      totalAmount,
    };
  },
});


export const getPayrollJvReimbursements = query({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(),
    groupBy: v.string(),
    employeesIn: v.string(),
    employeeType: v.string(),
    reportType: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const companyName = workspace?.name ?? "IndiaPay Workspace";

    let employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    if (args.employeeType === "Active Employees") {
      employees = employees.filter((e: any) => e.status !== "exited" && e.status !== "inactive");
    } else if (args.employeeType === "Past Employees") {
      employees = employees.filter((e: any) => e.status === "exited" || e.status === "inactive");
    }

    const empMap = new Map<string, any>();
    for (const e of employees) empMap.set(String(e._id), e);

    const claims = await ctx.db
      .query("reimbursementClaims")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const getGroupVal = (e: any, field: string) => {
      if (field === "Division") return e?.division || "Unassigned";
      if (field === "Cost Center") return e?.costCenter || "Unassigned";
      if (field === "Grade") return e?.grade || "Unassigned";
      if (field === "Designation") return e?.designation || "Unassigned";
      if (field === "Location") return e?.location || e?.workLocation || "Unassigned";
      if (field === "Department") return e?.department || "Unassigned";
      return "Unassigned";
    };

    const grouped = new Map<string, { debit: number; credit: number; count: number }>();
    for (const c of claims as any[]) {
      const emp = empMap.get(String(c.employeeId));
      if (!emp) continue;
      const g = getGroupVal(emp, args.groupBy);
      if (!grouped.has(g)) grouped.set(g, { debit: 0, credit: 0, count: 0 });
      const amt = Number(c.approvedAmount ?? c.amount ?? 0);
      const bucket = grouped.get(g)!;
      bucket.debit += amt;
      bucket.credit += amt;
      bucket.count += 1;
    }

    const rows = Array.from(grouped.entries()).map(([groupName, v]) => ({
      groupName,
      debit: v.debit,
      credit: v.credit,
      count: v.count,
    }));

    return {
      companyName,
      periodMonth: args.periodMonth,
      groupBy: args.groupBy,
      reportType: args.reportType,
      rows,
      totalDebit: rows.reduce((a, r) => a + r.debit, 0),
      totalCredit: rows.reduce((a, r) => a + r.credit, 0),
    };
  },
});


export const getPayrollJv = query({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(),
    groupBy: v.string(),
    employeesIn: v.string(),
    consolidated: v.optional(v.boolean()),
    employeeType: v.string(),
    reportType: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const companyName = workspace?.name ?? "IndiaPay Workspace";

    let employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    if (args.employeeType === "Active Employees") {
      employees = employees.filter((e: any) => e.status !== "exited" && e.status !== "inactive");
    } else if (args.employeeType === "Past Employees") {
      employees = employees.filter((e: any) => e.status === "exited" || e.status === "inactive");
    }

    const empMap = new Map<string, any>();
    for (const e of employees) empMap.set(String(e._id), e);

    const runs = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const run = runs.find((r: any) => r.periodMonth === args.periodMonth || r.month === args.periodMonth);

    const pItems = run
      ? await ctx.db
          .query("payrollItems")
          .withIndex("by_run", (q) => q.eq("payrollRunId", run._id))
          .collect()
      : [];

    const getGroupVal = (e: any) => {
      if (args.consolidated) return "Consolidated";
      if (args.groupBy === "Division") return e?.division || "Unassigned";
      if (args.groupBy === "Cost Center") return e?.costCenter || "Unassigned";
      if (args.groupBy === "Grade") return e?.grade || "Unassigned";
      if (args.groupBy === "Designation") return e?.designation || "Unassigned";
      if (args.groupBy === "Location") return e?.location || e?.workLocation || "Unassigned";
      if (args.groupBy === "Department") return e?.department || "Unassigned";
      return "Unassigned";
    };

    const groupedItems = new Map<string, any[]>();
    for (const pi of pItems as any[]) {
      const emp = empMap.get(String(pi.employeeId));
      if (!emp) continue;
      const g = getGroupVal(emp);
      if (!groupedItems.has(g)) groupedItems.set(g, []);
      groupedItems.get(g)!.push(pi);
    }
    if (groupedItems.size === 0) groupedItems.set("Unassigned", []);

    const groups = Array.from(groupedItems.entries()).map(([groupName, items]) => {
      const heads = [
        { name: "BASIC", count: 0, debit: 0, credit: 0 },
        { name: "CONVEYANCE", count: 0, debit: 0, credit: 0 },
        { name: "HRA", count: 0, debit: 0, credit: 0 },
        { name: "SPECIAL ALLOWANCE", count: 0, debit: 0, credit: 0 },
        { name: "ESI", count: 0, debit: 0, credit: 0 },
        { name: "PROF TAX", count: 0, debit: 0, credit: 0 },
        { name: "PF", count: 0, debit: 0, credit: 0 },
        { name: "SALARY CONTROL ACCOUNT", count: null as number | null, debit: 0, credit: 0 },
      ];
      for (const pi of items) {
        const b = Number(pi.basic ?? 0); if (b > 0) { heads[0]!.count! += 1; heads[0]!.debit += b; }
        const c = Number(pi.conveyance ?? 0); if (c > 0) { heads[1]!.count! += 1; heads[1]!.debit += c; }
        const h = Number(pi.hra ?? 0); if (h > 0) { heads[2]!.count! += 1; heads[2]!.debit += h; }
        const sa = Number(pi.specialAllowance ?? 0); if (sa > 0) { heads[3]!.count! += 1; heads[3]!.debit += sa; }
        const esi = Number(pi.esi ?? pi.esiEmployee ?? 0); if (esi > 0) { heads[4]!.count! += 1; heads[4]!.credit += esi; }
        const pt = Number(pi.pt ?? pi.professionalTax ?? 0); if (pt > 0) { heads[5]!.count! += 1; heads[5]!.credit += pt; }
        const pf = Number(pi.pf ?? pi.pfEmployee ?? 0); if (pf > 0) { heads[6]!.count! += 1; heads[6]!.credit += pf; }
        const net = Number(pi.netPay ?? 0); heads[7]!.credit += net;
      }
      const totalDebit = heads.reduce((a, r) => a + r.debit, 0);
      const totalCredit = heads.reduce((a, r) => a + r.credit, 0);
      return { groupName, rows: heads, totalDebit, totalCredit };
    });

    return {
      companyName,
      periodMonth: args.periodMonth,
      groupBy: args.groupBy,
      reportType: args.reportType,
      groups,
    };
  },
});


export const getOtherPayrollTransferStatements = query({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(),
    groupBy: v.string(),
    paymentType: v.string(),
    paymentOptions: v.string(),
    sortOrder: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const companyName = workspace?.name ?? "IndiaPay Workspace";

    const employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const runs = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const run = runs.find((r: any) => r.periodMonth === args.periodMonth || r.month === args.periodMonth);
    const payByEmp = new Map<string, number>();
    if (run) {
      const pItems = await ctx.db
        .query("payrollItems")
        .withIndex("by_run", (q) => q.eq("payrollRunId", run._id))
        .collect();
      for (const pi of pItems as any[]) {
        payByEmp.set(String(pi.employeeId), Number(pi.netPay ?? 0));
      }
    }

    const normalizeMode = (raw?: string) => {
      const s = (raw || "Bank Transfer").toLowerCase();
      if (s.includes("cash")) return "Cash";
      if (s.includes("cheque")) return "Cheque";
      if (s.includes("demand") || s === "dd") return "Demand Draft";
      if (s.includes("hold")) return "Hold Salary";
      if (s.includes("stop")) return "Stop Pay - DD";
      return "Bank Transfer";
    };

    const getGroupVal = (e: any) => {
      if (args.groupBy === "Location") return e.location || e.workLocation || "Unassigned";
      if (args.groupBy === "Grade") return e.grade || "Unassigned";
      if (args.groupBy === "Division") return e.division || "Unassigned";
      if (args.groupBy === "Designation") return e.designation || "Unassigned";
      if (args.groupBy === "Department") return e.department || "Unassigned";
      if (args.groupBy === "Cost Center") return e.costCenter || "Unassigned";
      return "Unassigned";
    };

    const grouped = new Map<string, any[]>();
    for (const emp of employees as any[]) {
      if (normalizeMode(emp.paymentMode) !== args.paymentType) continue;
      const g = getGroupVal(emp);
      if (!grouped.has(g)) grouped.set(g, []);
      grouped.get(g)!.push({
        empNo: emp.employeeIdNumber || emp.employeeId || "-",
        name: emp.fullName || `${emp.firstName ?? ""} ${emp.lastName ?? ""}`.trim() || "-",
        amount: payByEmp.get(String(emp._id)) ?? 0,
      });
    }

    const groups = Array.from(grouped.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([groupName, rows]) => {
        const sorted = [...rows].sort((a, b) =>
          args.sortOrder === "Name" ? a.name.localeCompare(b.name) : a.empNo.localeCompare(b.empNo)
        );
        const numbered = sorted.map((r, i) => ({ slNo: i + 1, ...r }));
        const total = numbered.reduce((acc, r) => acc + r.amount, 0);
        return { groupName, rows: numbered, total };
      });

    return {
      companyName,
      periodMonth: args.periodMonth,
      groupBy: args.groupBy,
      paymentType: args.paymentType,
      groups,
    };
  },
});


export const getPayrollTransferSummaries = query({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(),
    groupBy: v.string(),
    paymentType: v.string(),
    paymentOptions: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const companyName = workspace?.name ?? "IndiaPay Workspace";

    const employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const runs = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const run = runs.find((r: any) => r.periodMonth === args.periodMonth || r.month === args.periodMonth);
    const payByEmp = new Map<string, number>();
    if (run) {
      const pItems = await ctx.db
        .query("payrollItems")
        .withIndex("by_run", (q) => q.eq("payrollRunId", run._id))
        .collect();
      for (const pi of pItems as any[]) {
        payByEmp.set(String(pi.employeeId), Number(pi.netPay ?? 0));
      }
    }

    const normalizeMode = (raw?: string) => {
      const s = (raw || "Bank Transfer").toLowerCase();
      if (s.includes("cash")) return "Cash";
      if (s.includes("cheque")) return "Cheque";
      if (s.includes("demand") || s === "dd") return "Demand Draft";
      if (s.includes("hold")) return "Hold Salary";
      if (s.includes("stop")) return "Stop Pay - DD";
      return "Bank Transfer";
    };

    const getGroupVal = (e: any) => {
      if (args.groupBy === "Bank") return e.bankName || "Unassigned";
      if (args.groupBy === "Cost Center") return e.costCenter || "Unassigned";
      if (args.groupBy === "Department") return e.department || "Unassigned";
      if (args.groupBy === "Designation") return e.designation || "Unassigned";
      if (args.groupBy === "Division") return e.division || "Unassigned";
      if (args.groupBy === "Grade") return e.grade || "Unassigned";
      if (args.groupBy === "Location") return e.location || e.workLocation || "Unassigned";
      return "Unassigned";
    };

    const grouped = new Map<string, { noOfEmployees: number; totalCost: number }>();
    for (const emp of employees as any[]) {
      if (args.paymentType !== "ALL" && normalizeMode(emp.paymentMode) !== args.paymentType) continue;
      const g = getGroupVal(emp);
      if (!grouped.has(g)) grouped.set(g, { noOfEmployees: 0, totalCost: 0 });
      const b = grouped.get(g)!;
      b.noOfEmployees += 1;
      b.totalCost += payByEmp.get(String(emp._id)) ?? 0;
    }

    const rows = Array.from(grouped.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([groupName, v]) => ({ groupName, ...v }));

    return {
      companyName,
      periodMonth: args.periodMonth,
      groupBy: args.groupBy,
      paymentType: args.paymentType,
      rows,
      totalEmployees: rows.reduce((a, r) => a + r.noOfEmployees, 0),
      totalCost: rows.reduce((a, r) => a + r.totalCost, 0),
    };
  },
});


export const getSalaryBillRegister = query({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(),
    includeLeftEmployees: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const companyName = workspace?.name ?? "IndiaPay Workspace";

    let employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    if (!args.includeLeftEmployees) {
      employees = employees.filter((e: any) => e.status !== "exited" && e.status !== "inactive");
    }

    const runs = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const run = runs.find((r: any) => r.periodMonth === args.periodMonth || r.month === args.periodMonth);
    const itemByEmp = new Map<string, any>();
    if (run) {
      const pItems = await ctx.db
        .query("payrollItems")
        .withIndex("by_run", (q) => q.eq("payrollRunId", run._id))
        .collect();
      for (const pi of pItems as any[]) {
        itemByEmp.set(String(pi.employeeId), pi);
      }
    }

    const rows = (employees as any[]).map((emp, idx) => {
      const pi = itemByEmp.get(String(emp._id));
      const basic = Number(pi?.basic ?? 0);
      const hra = Number(pi?.hra ?? 0);
      const oa = Number(pi?.specialAllowance ?? 0);
      const ta = Number(pi?.conveyance ?? 0);
      const grossSalary = Number(pi?.gross ?? pi?.grossPay ?? basic + hra + oa + ta);
      const pf = Number(pi?.pf ?? pi?.pfEmployee ?? 0);
      const pt = Number(pi?.pt ?? pi?.professionalTax ?? 0);
      const tds = Number(pi?.tds ?? 0);
      const totalDeductions = Number(pi?.totalDeductions ?? pf + pt + tds);
      const netPayable = Number(pi?.netPay ?? grossSalary - totalDeductions);
      return {
        sNo: idx + 1,
        empNo: emp.employeeIdNumber || emp.employeeId || "-",
        name: emp.fullName || `${emp.firstName ?? ""} ${emp.lastName ?? ""}`.trim() || "-",
        designation: emp.designation || "-",
        doa: emp.dateOfJoining || "-",
        natureOfAppointment: emp.employmentType || "Permanent",
        presentBasic: basic,
        workingDays: Number(pi?.workingDays ?? 30),
        newPayBand: emp.grade || "-",
        workingDaysPayable: Number(pi?.paidDays ?? 30),
        basic,
        gradePay: 0,
        basicPayable: basic,
        da: 0,
        hra,
        ta,
        oa,
        daOnTa: 0,
        grossSalary,
        pf,
        pfLoan: 0,
        gpf: 0,
        gpfLoan: 0,
        tds,
        carUse: 0,
        advance: 0,
        pt,
        totalDeductions,
        netPayable,
        leaveEncashment: 0,
        gratuity: 0,
        edli: 0,
        adminCharges: 0,
      };
    });

    return {
      companyName,
      periodMonth: args.periodMonth,
      rows,
    };
  },
});


export const getSalaryRegisterCash = query({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(),
    groupBy: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const companyName = workspace?.name ?? "IndiaPay Workspace";

    const employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const runs = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const run = runs.find((r: any) => r.periodMonth === args.periodMonth || r.month === args.periodMonth);
    const itemByEmp = new Map<string, any>();
    if (run) {
      const pItems = await ctx.db
        .query("payrollItems")
        .withIndex("by_run", (q) => q.eq("payrollRunId", run._id))
        .collect();
      for (const pi of pItems as any[]) {
        itemByEmp.set(String(pi.employeeId), pi);
      }
    }

    const activeGroupBy = args.groupBy || "Department";
    const getGroupVal = (e: any) => {
      if (activeGroupBy === "Location") return e.location || e.workLocation || "Unassigned";
      if (activeGroupBy === "Grade") return e.grade || "Unassigned";
      if (activeGroupBy === "Division") return e.division || "Unassigned";
      if (activeGroupBy === "Designation") return e.designation || "Unassigned";
      if (activeGroupBy === "Cost Center") return e.costCenter || "Unassigned";
      return e.department || "Unassigned";
    };

    const grouped = new Map<string, any[]>();
    for (const emp of employees as any[]) {
      if (!(emp.paymentMode || "").toLowerCase().includes("cash")) continue;
      const g = getGroupVal(emp);
      if (!grouped.has(g)) grouped.set(g, []);
      const pi = itemByEmp.get(String(emp._id));
      const incomes: { description: string; value: number }[] = [];
      const basic = Number(pi?.basic ?? 0); if (basic > 0) incomes.push({ description: "BASIC", value: basic });
      const hra = Number(pi?.hra ?? 0); if (hra > 0) incomes.push({ description: "HRA", value: hra });
      const sa = Number(pi?.specialAllowance ?? 0); if (sa > 0) incomes.push({ description: "SPECIAL ALLOWANCE", value: sa });
      const deductions: { description: string; value: number }[] = [];
      const pf = Number(pi?.pf ?? pi?.pfEmployee ?? 0); if (pf > 0) deductions.push({ description: "PF", value: pf });
      const pt = Number(pi?.pt ?? pi?.professionalTax ?? 0); if (pt > 0) deductions.push({ description: "PROF TAX", value: pt });

      const totalIncome = incomes.reduce((a, r) => a + r.value, 0);
      const totalDeduction = deductions.reduce((a, r) => a + r.value, 0);
      const netPay = Number(pi?.netPay ?? totalIncome - totalDeduction);

      grouped.get(g)!.push({
        name: emp.fullName || `${emp.firstName ?? ""} ${emp.lastName ?? ""}`.trim() || "-",
        empNo: emp.employeeIdNumber || emp.employeeId || "-",
        lop: Number(pi?.lopDays ?? 0),
        department: emp.department || "-",
        designation: emp.designation || "-",
        incomes,
        deductions,
        totalIncome,
        totalDeduction,
        netPay,
      });
    }

    const groups = Array.from(grouped.entries()).map(([groupName, rows]) => ({
      groupName,
      rows: rows.map((r, i) => ({ slNo: i + 1, ...r })),
    }));

    return {
      companyName,
      periodMonth: args.periodMonth,
      groupBy: activeGroupBy,
      groups,
    };
  },
});


export const getDuplicateReport = query({
  args: {
    workspaceId: v.id("workspaces"),
    type: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const companyName = workspace?.name ?? "IndiaPay Workspace";

    const employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const getVal = (e: any) => {
      if (args.type === "Bank Account Number") return (e.bankAccountNumber || e.accountNumber || "").trim();
      if (args.type === "Employee No") return (e.employeeIdNumber || e.employeeId || "").trim();
      if (args.type === "ESI Number") return (e.esiNumber || e.esicIpNumber || "").trim();
      if (args.type === "PAN Number") return (e.panNumber || e.pan || "").trim();
      if (args.type === "PF Number") return (e.pfNumber || "").trim();
      if (args.type === "UAN Number") return (e.uanNumber || e.uan || "").trim();
      return "";
    };

    const byVal = new Map<string, any[]>();
    for (const emp of employees as any[]) {
      const val = getVal(emp);
      if (!val || val === "-") continue;
      if (!byVal.has(val)) byVal.set(val, []);
      byVal.get(val)!.push(emp);
    }

    const dupRows: any[] = [];
    for (const [val, list] of byVal.entries()) {
      if (list.length > 1) {
        for (const emp of list) {
          dupRows.push({
            empNo: emp.employeeIdNumber || emp.employeeId || "-",
            name: emp.fullName || `${emp.firstName ?? ""} ${emp.lastName ?? ""}`.trim() || "-",
            value: val,
            employeeStatus: emp.status || "active",
            leavingDate: emp.dateOfLeaving || "-",
          });
        }
      }
    }

    const rows = dupRows.map((r, i) => ({ slNo: i + 1, ...r }));

    return {
      companyName,
      type: args.type,
      rows,
    };
  },
});


export const getHoldReleaseSalaryReport = query({
  args: {
    workspaceId: v.id("workspaces"),
    fromPayroll: v.string(),
    toPayroll: v.string(),
    type: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const companyName = workspace?.name ?? "IndiaPay Workspace";

    const employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const empMap = new Map<string, any>();
    for (const e of employees) empMap.set(String(e._id), e);

    const holds = await ctx.db
      .query("payrollStopSalary")
      .withIndex("by_workspace_period", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const rows = (holds as any[])
      .filter((h) => {
        const m = h.periodMonth || "";
        if (m && (m < args.fromPayroll || m > args.toPayroll)) return false;
        const released = Boolean(h.isReleased || h.status === "released");
        if (args.type === "Hold Salary" && released) return false;
        if (args.type === "Release Salary" && !released) return false;
        return true;
      })
      .map((h) => {
        const emp = empMap.get(String(h.employeeId));
        const released = Boolean(h.isReleased || h.status === "released");
        return {
          empNo: emp?.employeeIdNumber || emp?.employeeId || "-",
          empName: emp?.fullName || `${emp?.firstName ?? ""} ${emp?.lastName ?? ""}`.trim() || "-",
          holdMonth: h.periodMonth || "-",
          releaseMonth: h.releaseMonth || "-",
          isReleased: released ? "Yes" : "No",
          holdRemarks: h.remarks || h.holdRemarks || "-",
          releaseRemarks: h.releaseRemarks || "-",
          holdReason: h.reason || h.holdReason || "-",
          releaseReason: h.releaseReason || "-",
          holdedSalary: Number(h.amount ?? h.holdedSalary ?? 0),
          releasedSalary: released ? Number(h.releasedAmount ?? h.amount ?? 0) : 0,
          bankName: emp?.bankName || "-",
          bankAccountNo: emp?.bankAccountNumber || emp?.accountNumber || "-",
        };
      });

    return {
      companyName,
      fromPayroll: args.fromPayroll,
      toPayroll: args.toPayroll,
      type: args.type,
      rows,
    };
  },
});


export const getEmployeeReconciliationReport = query({
  args: {
    workspaceId: v.id("workspaces"),
    payrollMonth: v.string(),
    showCurrent: v.optional(v.boolean()),
    showPrevious: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const companyName = workspace?.name ?? "IndiaPay Workspace";

    const [y, m] = args.payrollMonth.split("-").map(Number);
    const prevDate = y && m ? new Date(y, m - 2, 1) : new Date();
    const prevMonth = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, "0")}`;

    const runs = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const currRun = runs.find((r: any) => r.periodMonth === args.payrollMonth || r.month === args.payrollMonth);
    const prevRun = runs.find((r: any) => r.periodMonth === prevMonth || r.month === prevMonth);

    const currItems = currRun
      ? await ctx.db.query("payrollItems").withIndex("by_run", (q) => q.eq("payrollRunId", currRun._id)).collect()
      : [];
    const prevItems = prevRun
      ? await ctx.db.query("payrollItems").withIndex("by_run", (q) => q.eq("payrollRunId", prevRun._id)).collect()
      : [];

    const currSet = new Set(currItems.map((i: any) => String(i.employeeId)));
    const prevSet = new Set(prevItems.map((i: any) => String(i.employeeId)));

    const c1 = prevSet.size;
    const c2 = currSet.size;
    let c3 = 0;
    for (const id of currSet) if (!prevSet.has(id)) c3 += 1;
    let c7 = 0;
    for (const id of prevSet) if (!currSet.has(id)) c7 += 1;
    const net = (c1 + c3) - (c2 + c7);

    const summary = [
      { no: 1, label: `Employees processed in ${prevMonth}`, count: c1 },
      { no: 2, label: `Employees processed in ${args.payrollMonth} ( Including Settled )`, count: c2 },
      { no: 3, label: "Employees joined and not excluded", count: c3 },
      { no: 4, label: "Employees joined last month and processed for the first time this month", count: 0 },
      { no: 5, label: "Employees excluded last month but not resigned this month and not excluded this month", count: 0 },
      { no: 6, label: "Employees resigned last month but still a part of previous month and not In this month", count: 0 },
      { no: 7, label: "Employees in last month and excluded this month", count: c7 },
      { no: 8, label: "Employees in last month and resigned this month", count: 0 },
      { no: 9, label: "Employees in current month and joined after this month", count: 0 },
      { no: 10, label: `Employees resigned in previous month(s) and settled in ${args.payrollMonth}`, count: 0 },
      { no: 11, label: `Employees resigned in previous month(s) and settled in ${prevMonth}`, count: 0 },
      { no: 12, label: "NET ( 1 + 3 + 4 + 5 + 9) - ( 2 + 6 + 7 + 8 + 10 + 11 )", count: net },
    ];

    return {
      companyName,
      payrollMonth: args.payrollMonth,
      prevMonth,
      summary,
    };
  },
});


export const getNegativeCostReport = query({
  args: {
    workspaceId: v.id("workspaces"),
    payrollMonth: v.string(),
    sortOrder: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const companyName = workspace?.name ?? "IndiaPay Workspace";

    const employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const empMap = new Map<string, any>();
    for (const e of employees) empMap.set(String(e._id), e);

    const runs = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const run = runs.find((r: any) => r.periodMonth === args.payrollMonth || r.month === args.payrollMonth);

    const pItems = run
      ? await ctx.db.query("payrollItems").withIndex("by_run", (q) => q.eq("payrollRunId", run._id)).collect()
      : [];

    const negRows = (pItems as any[])
      .filter((pi) => Number(pi.netPay ?? 0) < 0)
      .map((pi) => {
        const emp = empMap.get(String(pi.employeeId));
        const income = Number(pi.gross ?? pi.grossPay ?? 0);
        const deduction = Number(pi.totalDeductions ?? 0);
        const netValue = Number(pi.netPay ?? 0);
        return {
          empNo: emp?.employeeIdNumber || emp?.employeeId || "-",
          name: emp?.fullName || `${emp?.firstName ?? ""} ${emp?.lastName ?? ""}`.trim() || "-",
          income,
          deduction,
          netValue,
        };
      });

    negRows.sort((a, b) =>
      args.sortOrder === "Name" ? a.name.localeCompare(b.name) : a.empNo.localeCompare(b.empNo)
    );

    const rows = negRows.map((r, i) => ({ slNo: i + 1, ...r }));

    return {
      companyName,
      payrollMonth: args.payrollMonth,
      rows,
      totalIncome: rows.reduce((a, r) => a + r.income, 0),
      totalDeduction: rows.reduce((a, r) => a + r.deduction, 0),
      totalNetValue: rows.reduce((a, r) => a + r.netValue, 0),
    };
  },
});


export const getPayrollReconciliationConsolidated = query({
  args: {
    workspaceId: v.id("workspaces"),
    fromPayroll: v.string(),
    toPayroll: v.string(),
    payrollItems: v.array(v.string()),
    showDifferences: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const companyName = workspace?.name ?? "IndiaPay Workspace";

    const months: string[] = [];
    const [fy, fm] = args.fromPayroll.split("-").map(Number);
    const [ty, tm] = args.toPayroll.split("-").map(Number);
    if (fy && fm && ty && tm) {
      let y = fy;
      let m = fm;
      let guard = 0;
      while ((y < ty || (y === ty && m <= tm)) && guard < 36) {
        months.push(`${y}-${String(m).padStart(2, "0")}`);
        m += 1;
        if (m > 12) { m = 1; y += 1; }
        guard += 1;
      }
    }
    if (months.length === 0) months.push(args.fromPayroll);

    const runs = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const headCounts: Record<string, number> = {};
    const values: Record<string, Record<string, number>> = {};
    for (const it of args.payrollItems) {
      values[it] = {};
      for (const mo of months) values[it]![mo] = 0;
    }

    for (const mo of months) {
      const run = runs.find((r: any) => r.periodMonth === mo || r.month === mo);
      if (!run) {
        headCounts[mo] = 0;
        continue;
      }
      const pItems = await ctx.db
        .query("payrollItems")
        .withIndex("by_run", (q) => q.eq("payrollRunId", run._id))
        .collect();
      headCounts[mo] = pItems.length;
      for (const pi of pItems as any[]) {
        for (const itemName of args.payrollItems) {
          let val = 0;
          if (itemName === "BASIC") val = Number(pi.basic ?? 0);
          else if (itemName === "HRA") val = Number(pi.hra ?? 0);
          else if (itemName === "CONVEYANCE") val = Number(pi.conveyance ?? 0);
          else if (itemName === "SPECIAL ALLOWANCE") val = Number(pi.specialAllowance ?? 0);
          else if (itemName === "PF") val = Number(pi.pf ?? pi.pfEmployee ?? 0);
          else if (itemName === "ESI") val = Number(pi.esi ?? pi.esiEmployee ?? 0);
          else if (itemName === "PROF TAX") val = Number(pi.pt ?? pi.professionalTax ?? 0);
          else if (itemName === "GROSS") val = Number(pi.gross ?? pi.grossPay ?? 0);
          else if (itemName === "NET PAY") val = Number(pi.netPay ?? 0);
          values[itemName]![mo] = (values[itemName]![mo] ?? 0) + val;
        }
      }
    }

    const firstMo = months[0]!;
    const lastMo = months[months.length - 1]!;
    const rows = args.payrollItems.map((itemName) => {
      const diff = (values[itemName]![lastMo] ?? 0) - (values[itemName]![firstMo] ?? 0);
      return {
        component: itemName,
        monthValues: values[itemName]!,
        difference: diff,
      };
    });

    const totalsByMonth: Record<string, number> = {};
    for (const mo of months) {
      totalsByMonth[mo] = rows.reduce((acc, r) => acc + (r.monthValues[mo] ?? 0), 0);
    }
    const totalDifference = (totalsByMonth[lastMo] ?? 0) - (totalsByMonth[firstMo] ?? 0);

    return {
      companyName,
      fromPayroll: args.fromPayroll,
      toPayroll: args.toPayroll,
      months,
      headCounts,
      showDifferences: Boolean(args.showDifferences),
      rows,
      totalsByMonth,
      totalDifference,
    };
  },
});


export const getEpfForm11Declaration = query({
  args: {
    workspaceId: v.id("workspaces"),
    employeeIds: v.optional(v.array(v.id("employees"))),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const companyName = workspace?.name ?? "IndiaPay Workspace";

    let employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    if (args.employeeIds && args.employeeIds.length > 0) {
      const set = new Set(args.employeeIds.map(String));
      employees = employees.filter((e) => set.has(String(e._id)));
    }

    const forms = (employees as any[]).map((e) => ({
      empId: String(e._id),
      empNo: e.employeeIdNumber || e.employeeId || "-",
      name: e.fullName || `${e.firstName ?? ""} ${e.lastName ?? ""}`.trim() || "-",
      fatherOrSpouseName: e.fatherName || e.spouseName || "-",
      dob: e.dateOfBirth || "-",
      gender: e.gender || "-",
      maritalStatus: e.maritalStatus || "-",
      email: e.email || e.personalEmail || "-",
      mobile: e.phone || e.mobile || "-",
      uan: e.uanNumber || e.uan || "-",
      pfNumber: e.pfNumber || "-",
      bankAccountNo: e.bankAccountNumber || e.accountNumber || "-",
      ifscCode: e.ifscCode || "-",
      aadhaar: e.aadhaarNumber || e.aadhaar || "-",
      pan: e.panNumber || e.pan || "-",
      doj: e.dateOfJoining || "-",
    }));

    return { companyName, forms };
  },
});


export const getEpfForm2 = query({
  args: {
    workspaceId: v.id("workspaces"),
    payrollMonth: v.string(),
    employeeIds: v.optional(v.array(v.id("employees"))),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const companyName = workspace?.name ?? "IndiaPay Workspace";

    let employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    if (args.employeeIds && args.employeeIds.length > 0) {
      const set = new Set(args.employeeIds.map(String));
      employees = employees.filter((e) => set.has(String(e._id)));
    }

    const forms = (employees as any[]).map((e) => ({
      empId: String(e._id),
      empNo: e.employeeIdNumber || e.employeeId || "-",
      name: (e.fullName || `${e.firstName ?? ""} ${e.lastName ?? ""}`.trim() || "-").toUpperCase(),
      fatherOrHusbandName: e.fatherName || e.spouseName || "-",
      dob: e.dateOfBirth || "-",
      sex: e.gender || "-",
      maritalStatus: e.maritalStatus || "-",
      accountNo: e.pfNumber || e.uanNumber || e.uan || "-",
      dojEpf: e.dateOfJoining || "-",
      dojEps: e.dateOfJoining || "-",
      permanentAddress: e.permanentAddress || e.address || "-",
      temporaryAddress: e.currentAddress || e.address || "-",
    }));

    return { companyName, payrollMonth: args.payrollMonth, forms };
  },
});


export const getPfAadhaarDetails = query({
  args: {
    workspaceId: v.id("workspaces"),
    onlyNewJoinees: v.optional(v.boolean()),
    employeeIds: v.optional(v.array(v.id("employees"))),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const companyName = workspace?.name ?? "IndiaPay Workspace";

    let employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    if (args.employeeIds && args.employeeIds.length > 0) {
      const set = new Set(args.employeeIds.map(String));
      employees = employees.filter((e) => set.has(String(e._id)));
    }

    if (args.onlyNewJoinees) {
      const now = new Date();
      const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
      employees = employees.filter((e: any) => (e.dateOfJoining || "").startsWith(ym));
    }

    const rows = (employees as any[]).map((e, idx) => {
      const name = e.fullName || `${e.firstName ?? ""} ${e.lastName ?? ""}`.trim() || "-";
      return {
        slNo: idx + 1,
        pfNumber: e.pfNumber || "-",
        name,
        aadhaarEnrolmentNo: e.aadhaarEnrolmentNo || "-",
        nameAsOnAadhaar: e.nameAsOnAadhaar || name,
        aadhaarNumber: e.aadhaarNumber || e.aadhaar || "-",
        bankAccountNumber: e.bankAccountNumber || e.accountNumber || "-",
        ifscCode: e.ifscCode || "-",
      };
    });

    return { companyName, rows };
  },
});


export const getPfCombinedChallan = query({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(),
    includePastEmployees: v.optional(v.boolean()),
    pfAdminPct: v.optional(v.number()),
    edliPct: v.optional(v.number()),
    edliAdminPct: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const companyName = workspace?.name ?? "IndiaPay Workspace";

    let employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    if (!args.includePastEmployees) {
      employees = employees.filter((e: any) => e.status !== "exited" && e.status !== "inactive");
    }
    const empSet = new Set(employees.map((e) => String(e._id)));

    const runs = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const run = runs.find((r: any) => r.periodMonth === args.periodMonth || r.month === args.periodMonth);

    const pItems = run
      ? await ctx.db.query("payrollItems").withIndex("by_run", (q) => q.eq("payrollRunId", run._id)).collect()
      : [];

    let totalPfWages = 0;
    let totalEmpPf = 0;
    let totalEmprPf = 0;
    let totalEps = 0;
    let subscriberCount = 0;

    for (const pi of pItems as any[]) {
      if (!empSet.has(String(pi.employeeId))) continue;
      const empPf = Number(pi.pf ?? pi.pfEmployee ?? 0);
      if (empPf <= 0) continue;
      subscriberCount += 1;
      const pfWage = Math.min(Number(pi.basic ?? 0), 15000);
      totalPfWages += pfWage;
      totalEmpPf += empPf;
      const eps = Math.round(pfWage * 0.0833);
      totalEps += eps;
      totalEmprPf += Math.max(0, empPf - eps);
    }

    const ac1 = totalEmpPf + totalEmprPf;
    const ac2 = Math.round(totalPfWages * ((args.pfAdminPct ?? 1.1) / 100));
    const ac10 = totalEps;
    const ac21 = Math.round(totalPfWages * ((args.edliPct ?? 0.5) / 100));
    const ac22 = Math.round(totalPfWages * ((args.edliAdminPct ?? 0.005) / 100));
    const grandTotal = ac1 + ac2 + ac10 + ac21 + ac22;

    return {
      companyName,
      periodMonth: args.periodMonth,
      subscriberCount,
      totalPfWages,
      ac1,
      ac2,
      ac10,
      ac21,
      ac22,
      grandTotal,
    };
  },
});

export const getPfCombinedChallanV1 = query({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(),
    pfFilingLocation: v.string(),
    includePastEmployees: v.optional(v.boolean()),
    showEpsBasic: v.optional(v.boolean()),
    suppressEmpAc21: v.optional(v.boolean()),
    suppressAdminAc21: v.optional(v.boolean()),
    includeVpfInPf: v.optional(v.boolean()),
    showZeroPfEmployees: v.optional(v.boolean()),
    generateWithPfArrears: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const companyName = workspace?.name ?? "IndiaPay Workspace";
    const companyAddress = (workspace as any)?.address ?? "";

    let employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    if (!args.includePastEmployees) {
      employees = employees.filter((e: any) => e.status !== "exited" && e.status !== "inactive");
    }
    const empSet = new Set(employees.map((e) => String(e._id)));

    const runs = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const run = runs.find((r: any) => r.periodMonth === args.periodMonth || r.month === args.periodMonth);

    const pItems = run
      ? await ctx.db.query("payrollItems").withIndex("by_run", (q) => q.eq("payrollRunId", run._id)).collect()
      : [];

    let wagesDueAc1 = 0;
    let wagesDueAc10 = 0;
    let wagesDueAc21 = 0;
    let totalEmpPf = 0;
    let totalEmprPf = 0;
    let totalEps = 0;
    let subscriberCount = 0;

    for (const pi of pItems as any[]) {
      if (!empSet.has(String(pi.employeeId))) continue;
      const basePf = Number(pi.pf ?? pi.pfEmployee ?? 0);
      const vpf = args.includeVpfInPf ? Number(pi.vpf ?? 0) : 0;
      const arrearPf = args.generateWithPfArrears ? Number(pi.pfArrear ?? 0) : 0;
      const empPf = basePf + vpf + arrearPf;
      if (empPf <= 0 && !args.showZeroPfEmployees) continue;

      subscriberCount += 1;
      const basic = Number(pi.basic ?? 0);
      const pfWage = Math.min(basic, 15000);
      wagesDueAc1 += basic;
      wagesDueAc10 += pfWage;
      wagesDueAc21 += basic;
      totalEmpPf += empPf;
      const eps = Math.round(pfWage * 0.0833);
      totalEps += eps;
      totalEmprPf += Math.max(0, basePf - eps);
    }

    const adminAc2 = Math.round(wagesDueAc1 * 0.005);
    const empAc21 = args.suppressEmpAc21 ? 0 : Math.round(wagesDueAc21 * 0.005);
    const adminAc21 = args.suppressAdminAc21 ? 0 : Math.round(wagesDueAc21 * 0.005);
    const adminAc22 = 0;

    const emprTotal = totalEmprPf + totalEps + empAc21;
    const empTotal = totalEmpPf;
    const adminTotal = adminAc2 + adminAc21 + adminAc22;

    const ac1Total = totalEmprPf + totalEmpPf;
    const ac2Total = adminAc2;
    const ac10Total = totalEps;
    const ac21Total = empAc21 + adminAc21;
    const ac22Total = adminAc22;
    const grandTotal = ac1Total + ac2Total + ac10Total + ac21Total + ac22Total;

    return {
      companyName,
      companyAddress,
      periodMonth: args.periodMonth,
      subscriberCountAc1: subscriberCount,
      subscriberCountAc10: subscriberCount,
      subscriberCountAc21: subscriberCount,
      wagesDueAc1,
      wagesDueAc10,
      wagesDueAc21,
      rows: [
        { sl: 1, particular: "Employer's Share of Cont.", ac1: totalEmprPf, ac2: null, ac10: totalEps, ac21: empAc21, ac22: null, total: emprTotal },
        { sl: 2, particular: "Employee's Share of Cont.", ac1: totalEmpPf, ac2: null, ac10: null, ac21: null, ac22: null, total: empTotal },
        { sl: 3, particular: "Administrative Charges", ac1: null, ac2: adminAc2, ac10: null, ac21: adminAc21, ac22: adminAc22, total: adminTotal },
        { sl: 4, particular: "Inspection Charges", ac1: null, ac2: null, ac10: null, ac21: null, ac22: null, total: 0 },
        { sl: 5, particular: "Penal Damages", ac1: null, ac2: null, ac10: null, ac21: null, ac22: null, total: null },
        { sl: 6, particular: "Miscellaneous Payments", ac1: null, ac2: null, ac10: null, ac21: null, ac22: null, total: null },
        { sl: 7, particular: "Past Accumulations", ac1: null, ac2: null, ac10: null, ac21: null, ac22: null, total: null },
      ],
      totals: {
        ac1: ac1Total,
        ac2: ac2Total,
        ac10: ac10Total,
        ac21: ac21Total,
        ac22: ac22Total,
        grandTotal,
      },
    };
  },
});

export const getPfForm10c = query({
  args: {
    workspaceId: v.id("workspaces"),
    employeeMode: v.union(v.literal("all"), v.literal("selected")),
    selectedEmployeeIds: v.optional(v.array(v.id("employees"))),
    addressType: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    let employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    if (args.employeeMode === "selected") {
      const sel = new Set((args.selectedEmployeeIds ?? []).map(String));
      employees = employees.filter((e) => sel.has(String(e._id)));
    }

    const addressType = args.addressType ?? "Permanent Address";

    const forms = employees.map((e: any) => {
      const addr =
        addressType === "Present Address"
          ? e.presentAddress ?? e.address ?? ""
          : addressType === "Contact Address"
          ? e.contactAddress ?? e.address ?? ""
          : e.permanentAddress ?? e.address ?? "";
      const fullName = `${e.firstName ?? ""} ${e.lastName ?? ""}`.trim() || String(e.name ?? "");
      return {
        _id: e._id,
        name: fullName.toUpperCase(),
        mobile: e.phone ?? e.mobile ?? "",
        uan: e.uan ?? e.uanNumber ?? "",
        dateOfJoining: e.dateOfJoining ?? e.joiningDate ?? "",
        dateOfLeaving: e.dateOfLeaving ?? e.exitDate ?? "",
        fullAddress: addr,
        pincode: e.pincode ?? e.zipCode ?? "",
      };
    });

    return {
      addressType,
      forms,
    };
  },
});

export const getPfCompositeClaimAadhar = query({
  args: {
    workspaceId: v.id("workspaces"),
    employeeMode: v.union(v.literal("all"), v.literal("selected")),
    selectedEmployeeIds: v.optional(v.array(v.id("employees"))),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    let employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    if (args.employeeMode === "selected") {
      const sel = new Set((args.selectedEmployeeIds ?? []).map(String));
      employees = employees.filter((e) => sel.has(String(e._id)));
    }

    const forms = employees.map((e: any) => {
      const fullName = `${e.firstName ?? ""} ${e.lastName ?? ""}`.trim() || String(e.name ?? "");
      return {
        _id: e._id,
        name: fullName.toUpperCase(),
        mobile: e.phone ?? e.mobile ?? "",
        uan: e.uan ?? e.uanNumber ?? "",
        aadhaar: e.aadhaar ?? e.aadhaarNumber ?? e.aadharNumber ?? "",
        dateOfJoining: e.dateOfJoining ?? e.joiningDate ?? "",
        dateOfLeaving: e.dateOfLeaving ?? e.exitDate ?? "",
        pan: e.pan ?? e.panNumber ?? "",
        reasonForLeaving: e.reasonForLeaving ?? e.exitReason ?? "",
        fullAddress: e.permanentAddress ?? e.address ?? "",
      };
    });

    return { forms };
  },
});

export const getPfForm12AV1 = query({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(),
    lastMonthSubscribers: v.optional(v.number()),
    newSubscribers: v.optional(v.number()),
    leftSubscribers: v.optional(v.number()),
    includePastEmployees: v.optional(v.boolean()),
    showVpf: v.optional(v.boolean()),
    roundOff: v.optional(v.boolean()),
    showAccount22: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const companyName = workspace?.name ?? "IndiaPay Workspace";
    const companyAddress = (workspace as any)?.address ?? "";

    let employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    if (!args.includePastEmployees) {
      employees = employees.filter((e: any) => e.status !== "exited" && e.status !== "inactive");
    }
    const empSet = new Set(employees.map((e) => String(e._id)));

    const runs = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const run = runs.find((r: any) => r.periodMonth === args.periodMonth || r.month === args.periodMonth);

    const pItems = run
      ? await ctx.db.query("payrollItems").withIndex("by_run", (q) => q.eq("payrollRunId", run._id)).collect()
      : [];

    let totalWages = 0;
    let totalEpsWages = 0;
    let totalEmpPf = 0;
    let totalVpf = 0;
    let totalEmprPf = 0;
    let totalEps = 0;
    let subscriberCount = 0;

    for (const pi of pItems as any[]) {
      if (!empSet.has(String(pi.employeeId))) continue;
      const empPf = Number(pi.pf ?? pi.pfEmployee ?? 0);
      if (empPf <= 0) continue;
      subscriberCount += 1;
      const basic = Number(pi.basic ?? 0);
      const pfWage = Math.min(basic, 15000);
      totalWages += basic;
      totalEpsWages += pfWage;
      totalEmpPf += empPf;
      if (args.showVpf) totalVpf += Number(pi.vpf ?? 0);
      const eps = Math.round(pfWage * 0.0833);
      totalEps += eps;
      totalEmprPf += Math.max(0, empPf - eps);
    }

    const rFn = (n: number) => (args.roundOff ? Math.round(n) : Number(n.toFixed(2)));
    const adminDueAc1 = rFn(totalWages * 0.005);
    const edliEmpr = rFn(totalWages * 0.005);

    const autoNew = employees.filter((e: any) => String(e.dateOfJoining ?? e.joiningDate ?? "").startsWith(args.periodMonth)).length;
    const autoLeft = employees.filter((e: any) => String(e.dateOfLeaving ?? e.exitDate ?? "").startsWith(args.periodMonth)).length;
    const newSubs = args.newSubscribers !== undefined ? args.newSubscribers : autoNew;
    const leftSubs = args.leftSubscribers !== undefined ? args.leftSubscribers : autoLeft;
    const lastSubs = args.lastMonthSubscribers !== undefined ? args.lastMonthSubscribers : Math.max(0, subscriberCount - newSubs + leftSubs);
    const netSubscribers = Math.max(0, lastSubs + newSubs - leftSubs);

    return {
      companyName,
      companyAddress,
      periodMonth: args.periodMonth,
      totalEmployees: subscriberCount,
      lastMonthSubscribers: lastSubs,
      newSubscribers: newSubs,
      leftSubscribers: leftSubs,
      netSubscribers,
      ac1: {
        wages: rFn(totalWages),
        empDue: rFn(totalEmpPf),
        emprDue: rFn(totalEmprPf),
        empRemitted: rFn(totalEmpPf),
        vpfRemitted: rFn(totalVpf),
        emprRemitted: rFn(totalEmprPf),
        adminDue: adminDueAc1,
        adminRemitted: adminDueAc1,
      },
      ac10: {
        wages: rFn(totalEpsWages),
        emprDue: rFn(totalEps),
        emprRemitted: rFn(totalEps),
      },
      ac21: {
        wages: rFn(totalWages),
        emprDue: edliEmpr,
        emprRemitted: edliEmpr,
        adminDue: 0,
        adminRemitted: 0,
      },
      showAccount22: !!args.showAccount22,
    };
  },
});

export const getPfForm3A = query({
  args: {
    workspaceId: v.id("workspaces"),
    fromDate: v.string(),
    toDate: v.string(),
    employeeMode: v.union(v.literal("all"), v.literal("selected")),
    selectedEmployeeIds: v.optional(v.array(v.id("employees"))),
    doNotRoundOff: v.optional(v.boolean()),
    showVpf: v.optional(v.boolean()),
    generateWithPfArrears: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const companyName = workspace?.name ?? "IndiaPay Workspace";
    const companyAddress = (workspace as any)?.address ?? "";

    let employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    if (args.employeeMode === "selected") {
      const sel = new Set((args.selectedEmployeeIds ?? []).map(String));
      employees = employees.filter((e) => sel.has(String(e._id)));
    }

    const fromMonth = args.fromDate.slice(0, 7);
    const toMonth = args.toDate.slice(0, 7);

    const runs = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const matchingRuns = runs.filter((r: any) => {
      const m = r.periodMonth ?? r.month ?? "";
      return m >= fromMonth && m <= toMonth;
    });

    const itemsByEmp = new Map<string, any[]>();
    for (const run of matchingRuns) {
      const pItems = await ctx.db
        .query("payrollItems")
        .withIndex("by_run", (q) => q.eq("payrollRunId", run._id))
        .collect();
      const monthLabel = (run as any).periodMonth ?? (run as any).month ?? "";
      for (const pi of pItems as any[]) {
        const eid = String(pi.employeeId);
        if (!itemsByEmp.has(eid)) itemsByEmp.set(eid, []);
        itemsByEmp.get(eid)!.push({ ...pi, monthLabel });
      }
    }

    const rFn = (n: number) => (args.doNotRoundOff ? Number(n.toFixed(2)) : Math.round(n));

    const cards = employees.map((e: any) => {
      const fullName = `${e.firstName ?? ""} ${e.lastName ?? ""}`.trim() || String(e.name ?? "");
      const empItems = itemsByEmp.get(String(e._id)) ?? [];
      let totalWages = 0;
      let totalEmpEpf = 0;
      let totalEmprEpf = 0;
      let totalEps = 0;

      const months = empItems.map((pi: any) => {
        const basic = Number(pi.basic ?? 0);
        const pfWage = Math.min(basic, 15000);
        const basePf = Number(pi.pf ?? pi.pfEmployee ?? 0);
        const vpf = args.showVpf ? Number(pi.vpf ?? 0) : 0;
        const arrear = args.generateWithPfArrears ? Number(pi.pfArrear ?? 0) : 0;
        const empEpf = rFn(basePf + vpf + arrear);
        const eps = rFn(pfWage * 0.0833);
        const emprEpf = rFn(Math.max(0, basePf - eps));

        totalWages += rFn(pfWage);
        totalEmpEpf += empEpf;
        totalEmprEpf += emprEpf;
        totalEps += eps;

        return {
          month: pi.monthLabel,
          wages: rFn(pfWage),
          empEpf,
          emprEpf,
          eps,
        };
      });

      return {
        _id: e._id,
        accountNo: e.pfNumber ?? e.pfNo ?? e.uan ?? "",
        name: fullName,
        fatherOrHusbandName: e.fatherName ?? e.spouseName ?? "",
        months,
        totals: {
          wages: totalWages,
          empEpf: totalEmpEpf,
          emprEpf: totalEmprEpf,
          eps: totalEps,
          ac1Total: totalEmpEpf + totalEmprEpf,
          ac10Total: totalEps,
        },
      };
    });

    return {
      companyName,
      companyAddress,
      fromDate: args.fromDate,
      toDate: args.toDate,
      cards,
    };
  },
});


export const getPfForm10 = query({
  args: {
    workspaceId: v.id("workspaces"),
    fromDate: v.string(),
    toDate: v.string(),
    sortOrder: v.optional(v.string()),
    showEmployeeNoInRemarks: v.optional(v.boolean()),
    showUanInAccountColumn: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const companyName = workspace?.name ?? "IndiaPay Workspace";
    const companyAddress = (workspace as any)?.address ?? "";

    const employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const leaving = employees.filter((e: any) => {
      const dol = e.dateOfLeaving ?? e.exitDate ?? "";
      if (!dol) return false;
      return dol >= args.fromDate && dol <= args.toDate;
    });

    const mapped = leaving.map((e: any) => {
      const fullName = `${e.firstName ?? ""} ${e.lastName ?? ""}`.trim() || String(e.name ?? "");
      const empNo = e.employeeIdNumber ?? e.employeeId ?? "";
      const pfNo = e.pfNumber ?? e.pfNo ?? "";
      const uan = e.uan ?? e.uanNumber ?? "";
      const accountNo = args.showUanInAccountColumn ? (uan || pfNo) : (pfNo || uan);
      const remarks = args.showEmployeeNoInRemarks && empNo ? `Emp No: ${empNo}` : (e.exitRemarks ?? "");
      return {
        _id: e._id,
        employeeNo: empNo,
        pfNo,
        uan,
        accountNo,
        memberName: fullName,
        fatherOrHusbandName: e.fatherName ?? e.spouseName ?? "",
        dateOfLeaving: e.dateOfLeaving ?? e.exitDate ?? "",
        reasonForLeaving: e.reasonForLeaving ?? e.exitReason ?? "",
        remarks,
      };
    });

    const sortOrder = args.sortOrder ?? "Employee No";
    mapped.sort((a, b) => {
      if (sortOrder === "Leaving Date") return a.dateOfLeaving.localeCompare(b.dateOfLeaving);
      if (sortOrder === "Name") return a.memberName.localeCompare(b.memberName);
      if (sortOrder === "PF No") return a.pfNo.localeCompare(b.pfNo);
      if (sortOrder === "UAN No") return a.uan.localeCompare(b.uan);
      return a.employeeNo.localeCompare(b.employeeNo);
    });

    return {
      companyName,
      companyAddress,
      fromDate: args.fromDate,
      toDate: args.toDate,
      rows: mapped,
    };
  },
});

export const getPfForm12A = query({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(),
    lastMonthSubscribers: v.number(),
    newSubscribers: v.number(),
    leftSubscribers: v.number(),
    includePastEmployees: v.optional(v.boolean()),
    edliPct: v.optional(v.number()),
    pfAdminPct: v.optional(v.number()),
    edliAdminPct: v.optional(v.number()),
    calcEdliOnFull: v.optional(v.boolean()),
    showVpf: v.optional(v.boolean()),
    roundOff: v.optional(v.boolean()),
    showZeroPf: v.optional(v.boolean()),
    showAccount22: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const companyName = workspace?.name ?? "IndiaPay Workspace";
    const companyAddress = (workspace as any)?.address ?? "";

    let employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    if (!args.includePastEmployees) {
      employees = employees.filter((e: any) => e.status !== "exited" && e.status !== "inactive");
    }
    const empSet = new Set(employees.map((e) => String(e._id)));

    const runs = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const run = runs.find((r: any) => r.periodMonth === args.periodMonth || r.month === args.periodMonth);

    const pItems = run
      ? await ctx.db.query("payrollItems").withIndex("by_run", (q) => q.eq("payrollRunId", run._id)).collect()
      : [];

    let totalWages = 0;
    let totalEdliWages = 0;
    let totalEmpPf = 0;
    let totalVpf = 0;
    let totalEmprPf = 0;
    let totalEps = 0;
    let subscriberCount = 0;

    for (const pi of pItems as any[]) {
      if (!empSet.has(String(pi.employeeId))) continue;
      const empPf = Number(pi.pf ?? pi.pfEmployee ?? 0);
      if (empPf <= 0 && !args.showZeroPf) continue;
      subscriberCount += 1;
      const basic = Number(pi.basic ?? 0);
      const pfWage = Math.min(basic, 15000);
      totalWages += pfWage;
      totalEdliWages += args.calcEdliOnFull ? basic : pfWage;
      totalEmpPf += empPf;
      if (args.showVpf) totalVpf += Number(pi.vpf ?? 0);
      const eps = Math.round(pfWage * 0.0833);
      totalEps += eps;
      totalEmprPf += Math.max(0, empPf - eps);
    }

    const rFn = (n: number) => (args.roundOff ? Math.round(n) : Number(n.toFixed(2)));
    const adminDueAc1 = rFn(totalWages * ((args.pfAdminPct ?? 1.1) / 100));
    const edliEmpr = rFn(totalEdliWages * ((args.edliPct ?? 0.5) / 100));
    const edliAdmin = rFn(totalEdliWages * ((args.edliAdminPct ?? 0.005) / 100));

    const netSubscribers = Math.max(0, args.lastMonthSubscribers + args.newSubscribers - args.leftSubscribers);

    return {
      companyName,
      companyAddress,
      periodMonth: args.periodMonth,
      totalEmployees: subscriberCount,
      netSubscribers,
      lastMonthSubscribers: args.lastMonthSubscribers,
      newSubscribers: args.newSubscribers,
      leftSubscribers: args.leftSubscribers,
      ac1: {
        wages: rFn(totalWages),
        empDue: rFn(totalEmpPf),
        emprDue: rFn(totalEmprPf),
        empRemitted: rFn(totalEmpPf),
        vpfRemitted: rFn(totalVpf),
        emprRemitted: rFn(totalEmprPf),
        adminDue: adminDueAc1,
        adminRemitted: adminDueAc1,
      },
      ac10: {
        wages: rFn(totalWages),
        emprDue: rFn(totalEps),
        emprRemitted: rFn(totalEps),
      },
      ac21: {
        wages: rFn(totalEdliWages),
        emprDue: edliEmpr,
        emprRemitted: edliEmpr,
        adminDue: edliAdmin,
        adminRemitted: edliAdmin,
      },
      showAccount22: !!args.showAccount22,
    };
  },
});

export const getPfForm19 = query({
  args: {
    workspaceId: v.id("workspaces"),
    employeeMode: v.union(v.literal("all"), v.literal("selected")),
    selectedEmployeeIds: v.optional(v.array(v.id("employees"))),
    addressType: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    let employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    if (args.employeeMode === "selected") {
      const sel = new Set((args.selectedEmployeeIds ?? []).map(String));
      employees = employees.filter((e) => sel.has(String(e._id)));
    }

    const addressType = args.addressType ?? "Permanent Address";

    const forms = employees.map((e: any) => {
      const fullName = `${e.firstName ?? ""} ${e.lastName ?? ""}`.trim() || String(e.name ?? "");
      const addr =
        addressType === "Present Address"
          ? e.presentAddress ?? e.address ?? ""
          : addressType === "Contact Address"
          ? e.contactAddress ?? e.address ?? ""
          : e.permanentAddress ?? e.address ?? "";
      return {
        _id: e._id,
        name: fullName.toUpperCase(),
        mobile: e.phone ?? e.mobile ?? "",
        uan: e.uan ?? e.uanNumber ?? "",
        dateOfLeaving: e.dateOfLeaving ?? e.exitDate ?? "",
        reasonForLeaving: e.reasonForLeaving ?? e.exitReason ?? "",
        pan: e.pan ?? e.panNumber ?? "",
        fullAddress: addr,
      };
    });

    return {
      addressType,
      forms,
    };
  },
});


export const getPfForm5 = query({
  args: {
    workspaceId: v.id("workspaces"),
    fromDate: v.string(),
    toDate: v.string(),
    firstPayroll: v.optional(v.boolean()),
    sortBy: v.optional(v.string()),
    usePfJoinDate: v.optional(v.boolean()),
    showEmployeeNoInRemarks: v.optional(v.boolean()),
    showZeroPf: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const companyName = workspace?.name ?? "IndiaPay Workspace";
    const companyAddress = (workspace as any)?.address ?? "";

    const employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const joined = employees.filter((e: any) => {
      const doj =
        (args.usePfJoinDate ?? true)
          ? e.pfJoinDate ?? e.dateOfJoining ?? e.joiningDate ?? ""
          : e.dateOfJoining ?? e.joiningDate ?? "";
      if (!doj) return false;
      return doj >= args.fromDate && doj <= args.toDate;
    });

    const mapped = joined.map((e: any) => {
      const fullName = `${e.firstName ?? ""} ${e.lastName ?? ""}`.trim() || String(e.name ?? "");
      const empNo = e.employeeIdNumber ?? e.employeeId ?? "";
      const pfNo = e.pfNumber ?? e.pfNo ?? e.uan ?? "";
      const joinDate =
        (args.usePfJoinDate ?? true)
          ? e.pfJoinDate ?? e.dateOfJoining ?? e.joiningDate ?? ""
          : e.dateOfJoining ?? e.joiningDate ?? "";
      const remarks = (args.showEmployeeNoInRemarks ?? true) && empNo ? `Emp No: ${empNo}` : "";
      return {
        _id: e._id,
        employeeNo: empNo,
        pfNo,
        accountNo: pfNo,
        name: fullName,
        fatherOrHusbandName: e.fatherName ?? e.spouseName ?? "",
        dateOfBirth: e.dateOfBirth ?? e.dob ?? "",
        sex: e.gender ?? e.sex ?? "",
        dateOfJoiningFund: joinDate,
        previousService: e.previousService ?? "",
        remarks,
      };
    });

    const sortBy = args.sortBy ?? "Employee No";
    mapped.sort((a, b) => {
      if (sortBy === "Join Date") return a.dateOfJoiningFund.localeCompare(b.dateOfJoiningFund);
      if (sortBy === "Name") return a.name.localeCompare(b.name);
      if (sortBy === "PF No") return a.pfNo.localeCompare(b.pfNo);
      return a.employeeNo.localeCompare(b.employeeNo);
    });

    return {
      companyName,
      companyAddress,
      fromDate: args.fromDate,
      toDate: args.toDate,
      rows: mapped,
    };
  },
});


export const getPfForm6A = query({
  args: {
    workspaceId: v.id("workspaces"),
    fromMonth: v.string(),
    employeeMode: v.union(v.literal("all"), v.literal("selected")),
    selectedEmployeeIds: v.optional(v.array(v.id("employees"))),
    pfAdminPct: v.optional(v.number()),
    edliPct: v.optional(v.number()),
    edliAdminPct: v.optional(v.number()),
    calcEdliOnFull: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthenticated");
    const membership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userId).eq("workspaceId", args.workspaceId)
      )
      .first();
    if (!membership || !["admin", "owner", "hr"].includes(membership.role)) {
      throw new Error("Forbidden");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const companyName = workspace?.name ?? "IndiaPay Workspace";
    const companyAddress = (workspace as any)?.address ?? "";

    let employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    if (args.employeeMode === "selected") {
      const sel = new Set((args.selectedEmployeeIds ?? []).map(String));
      employees = employees.filter((e) => sel.has(String(e._id)));
    }
    const empMap = new Map(employees.map((e: any) => [String(e._id), e]));

    const runs = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const run = runs.find((r: any) => r.periodMonth === args.fromMonth || r.month === args.fromMonth);
    const pItems = run
      ? await ctx.db.query("payrollItems").withIndex("by_run", (q) => q.eq("payrollRunId", run._id)).collect()
      : [];

    const rows: any[] = [];
    let totalWages = 0;
    let totalEdliWages = 0;
    let totalWorkerEpf = 0;
    let totalEmprEpf = 0;
    let totalEmprEps = 0;

    for (const pi of pItems as any[]) {
      const emp = empMap.get(String(pi.employeeId));
      if (!emp) continue;
      const workerEpf = Number(pi.pf ?? pi.pfEmployee ?? 0);
      if (workerEpf <= 0) continue;

      const basic = Number(pi.basic ?? 0);
      const pfWage = Math.min(basic, 15000);
      const eps = Math.round(pfWage * 0.0833);
      const emprEpf = Math.max(0, workerEpf - eps);
      const fullName = `${emp.firstName ?? ""} ${emp.lastName ?? ""}`.trim() || String(emp.name ?? "");

      totalWages += pfWage;
      totalEdliWages += args.calcEdliOnFull ? basic : pfWage;
      totalWorkerEpf += workerEpf;
      totalEmprEpf += emprEpf;
      totalEmprEps += eps;

      rows.push({
        _id: emp._id,
        accountNo: emp.pfNumber ?? emp.pfNo ?? emp.uan ?? "",
        name: fullName,
        wages: pfWage,
        workerEpf,
        emprEpf,
        emprEps: eps,
        emprTotal: emprEpf + eps,
        refundOfAdvance: 0,
        vpfRate: Number(pi.vpf ?? 0) > 0 ? "VPF" : "",
        remarks: emp.exitRemarks ?? "",
      });
    }

    const ac1 = totalWorkerEpf + totalEmprEpf;
    const ac10 = totalEmprEps;
    const ac21 = Math.round(totalEdliWages * ((args.edliPct ?? 0.5) / 100));
    const ac2 = Math.round(totalWages * ((args.pfAdminPct ?? 1.1) / 100));
    const edliAdm = Math.round(totalEdliWages * ((args.edliAdminPct ?? 0.005) / 100));

    return {
      companyName,
      companyAddress,
      fromMonth: args.fromMonth,
      rows,
      totals: {
        wages: totalWages,
        workerEpf: totalWorkerEpf,
        emprEpf: totalEmprEpf,
        emprEps: totalEmprEps,
        emprTotal: totalEmprEpf + totalEmprEps,
        refundOfAdvance: 0,
        aggregateCosts: totalWorkerEpf + totalEmprEpf + totalEmprEps,
      },
      remittance: {
        ac1,
        ac10,
        ac21,
        ac2,
        edliAdm,
      },
    };
  },
});
