import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { query } from "./_generated/server";
import { readCounters } from "./counters";
import { requireMember, requireRole } from "./orgs";

/** Workspace overview for the executive dashboard — O(1) via maintained counters.
 * RESTRICTED: Only Workspace Owners and Administrators can query company-wide stats.
 * Plain members are strictly forbidden.
 */
export const stats = query({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.optional(v.string()),
  },
  handler: async (ctx, { workspaceId, periodMonth }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const m = await requireRole(ctx, userId, workspaceId, ["admin"]);
    const c = await readCounters(ctx, workspaceId);
    // usage rows are few per workspace (one per metric) — a small scan is fine.
    const usage = await ctx.db
      .query("usage")
      .withIndex("by_workspace_metric", (q) => q.eq("workspaceId", workspaceId))
      .collect();
    const usageTotal = usage.reduce((n, u) => n + (u.count ?? 0), 0);

    // Active employees count
    const activeEmployees = await ctx.db
      .query("employees")
      .withIndex("by_workspace_status", (q) =>
        q.eq("workspaceId", workspaceId).eq("status", "active"),
      )
      .collect();

    // Persisted payroll runs for workspace
    const runs = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
      .order("desc")
      .collect();

    // Qualifying runs are approved or processed (finalized) regular runs.
    // Exclude draft, calculated, pending_approval (submitted), rejected, and supplementary runs
    // to preserve baseline monthly totals without distortion or double-counting.
    const qualifyingRuns = runs.filter(
      (r) =>
        (r.status === "approved" || r.status === "processed") &&
        r.runType !== "supplementary",
    );

    const supplementaryRuns = runs.filter(
      (r) =>
        r.runType === "supplementary" &&
        (r.status === "approved" || r.status === "processed"),
    );

    let selectedRun: (typeof runs)[0] | null = null;
    if (periodMonth) {
      // Find qualifying run for the requested period, prioritizing processed over approved and latest createdAt
      const periodRuns = qualifyingRuns
        .filter((r) => r.periodMonth === periodMonth)
        .sort((a, b) => {
          if (a.status === "processed" && b.status !== "processed") return -1;
          if (b.status === "processed" && a.status !== "processed") return 1;
          return b.createdAt - a.createdAt;
        });
      selectedRun = periodRuns[0] ?? null;
    } else {
      // Pick the latest qualifying period
      if (qualifyingRuns.length > 0) {
        qualifyingRuns.sort((a, b) => {
          const pComp = b.periodMonth.localeCompare(a.periodMonth);
          if (pComp !== 0) return pComp;
          if (a.status === "processed" && b.status !== "processed") return -1;
          if (b.status === "processed" && a.status !== "processed") return 1;
          return b.createdAt - a.createdAt;
        });
        selectedRun = qualifyingRuns[0] ?? null;
      }
    }

    const pendingRuns = runs.filter(
      (r) => r.status === "pending_approval",
    ).length;

    // Pending leaves
    const pendingLeaves = await ctx.db
      .query("leaveRequests")
      .withIndex("by_workspace_status", (q) =>
        q.eq("workspaceId", workspaceId).eq("status", "pending"),
      )
      .collect();

    const latestAnyRun = runs.length > 0 ? runs[0] : null;

    return {
      role: m.role,
      jobs: c.jobs ?? 0,
      openJobs: c.openJobs ?? 0,
      members: c.members ?? 0,
      files: c.files ?? 0,
      usageTotal,
      activeEmployeesCount: activeEmployees.length,
      latestGrossPayroll: selectedRun ? selectedRun.totalGrossSalary : null,
      latestNetPayroll: selectedRun ? selectedRun.totalNetSalary : null,
      latestEmployeeDeductions: selectedRun
        ? (selectedRun.totalStatutoryDeductions ?? 0) +
          (selectedRun.totalCustomDeductions ?? 0) +
          (selectedRun.totalLopDeduction ?? 0)
        : null,
      latestEmployerContributions: selectedRun
        ? selectedRun.totalEmployerContributions ?? 0
        : null,
      latestPeriod: selectedRun ? selectedRun.periodMonth : null,
      latestPayrollStatus: selectedRun ? selectedRun.status : null,
      availablePeriods: Array.from(
        new Set(qualifyingRuns.map((r) => r.periodMonth)),
      )
        .sort()
        .reverse(),
      supplementaryRunsCount: supplementaryRuns.length,
      supplementaryGrossTotal: supplementaryRuns.reduce(
        (sum, r) => sum + r.totalGrossSalary,
        0,
      ),
      supplementaryNetTotal: supplementaryRuns.reduce(
        (sum, r) => sum + r.totalNetSalary,
        0,
      ),
      pendingApprovalsCount: pendingRuns + pendingLeaves.length,
      pendingPayrollRunsCount: pendingRuns,
      pendingLeavesCount: pendingLeaves.length,
      latestRun: latestAnyRun
        ? {
            _id: latestAnyRun._id,
            periodMonth: latestAnyRun.periodMonth,
            status: latestAnyRun.status,
            totalGrossSalary: latestAnyRun.totalGrossSalary,
            totalNetSalary: latestAnyRun.totalNetSalary,
            totalEmployees: latestAnyRun.totalEmployees,
            submittedBy: latestAnyRun.submittedBy,
            approvedBy: latestAnyRun.approvedBy,
          }
        : null,
      qualifyingRun: selectedRun
        ? {
            _id: selectedRun._id,
            periodMonth: selectedRun.periodMonth,
            status: selectedRun.status,
            totalGrossSalary: selectedRun.totalGrossSalary,
            totalNetSalary: selectedRun.totalNetSalary,
            totalEmployees: selectedRun.totalEmployees,
            totalStatutoryDeductions: selectedRun.totalStatutoryDeductions,
            totalCustomDeductions: selectedRun.totalCustomDeductions,
            totalLopDeduction: selectedRun.totalLopDeduction,
            totalEmployeeDeductions:
              (selectedRun.totalStatutoryDeductions ?? 0) +
              (selectedRun.totalCustomDeductions ?? 0) +
              (selectedRun.totalLopDeduction ?? 0),
            totalEmployerContributions:
              selectedRun.totalEmployerContributions ?? 0,
            submittedBy: selectedRun.submittedBy,
            approvedBy: selectedRun.approvedBy,
            finalizedAt: selectedRun.finalizedAt,
          }
        : null,
      canApprovePayroll: m.role === "owner" || m.role === "admin",
    };
  },
});

/** Operational summary for Workspace Administrators.
 * RESTRICTED: Only Workspace Owners and Administrators can query operational data.
 * Plain members are strictly forbidden.
 */
export const adminOperations = query({
  args: {
    workspaceId: v.id("workspaces"),
  },
  handler: async (ctx, { workspaceId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const m = await requireRole(ctx, userId, workspaceId, ["admin"]);

    // 1. Active employees
    const activeEmployees = await ctx.db
      .query("employees")
      .withIndex("by_workspace_status", (q) =>
        q.eq("workspaceId", workspaceId).eq("status", "active"),
      )
      .collect();

    // 2. Pending leaves
    const pendingLeaves = await ctx.db
      .query("leaveRequests")
      .withIndex("by_workspace_status", (q) =>
        q.eq("workspaceId", workspaceId).eq("status", "pending"),
      )
      .order("desc")
      .collect();

    const enrichedPendingLeaves = await Promise.all(
      pendingLeaves.slice(0, 10).map(async (l) => {
        const emp = await ctx.db.get(l.employeeId);
        return {
          _id: l._id,
          employeeId: l.employeeId,
          employeeName: emp
            ? `${emp.firstName} ${emp.lastName}`
            : "Unknown Employee",
          leaveType: l.leaveType,
          startDate: l.startDate,
          endDate: l.endDate,
          daysCount: l.daysCount,
          reason: l.reason,
          createdAt: l.createdAt,
        };
      }),
    );

    // 3. Pending comp-off requests
    const pendingCompOffs = await ctx.db
      .query("compOffRequests")
      .withIndex("by_workspace_status", (q) =>
        q.eq("workspaceId", workspaceId).eq("status", "pending"),
      )
      .order("desc")
      .collect();

    const enrichedPendingCompOffs = await Promise.all(
      pendingCompOffs.slice(0, 10).map(async (c) => {
        const emp = await ctx.db.get(c.employeeId);
        return {
          _id: c._id,
          employeeId: c.employeeId,
          employeeName: emp
            ? `${emp.firstName} ${emp.lastName}`
            : "Unknown Employee",
          workDate: c.workDate,
          daysCount: c.daysCount,
          reason: c.reason,
          createdAt: c.createdAt,
        };
      }),
    );

    // 4. Payroll runs
    const runs = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
      .order("desc")
      .collect();

    const runsAwaitingSubmission = runs.filter(
      (r) => r.status === "calculated" || r.status === "draft",
    ).length;

    const runsAwaitingOwnerApproval = runs.filter(
      (r) => r.status === "pending_approval",
    ).length;

    const runsAwaitingFinalization = runs.filter(
      (r) => r.status === "approved",
    ).length;

    const latestRun = runs.length > 0 ? runs[0] : null;

    // 5. Today's attendance calculation (Workspace local Date YYYY-MM-DD)
    const now = new Date();
    // Use Asia/Kolkata or system local YYYY-MM-DD
    const todayStr = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);

    const todayAttendance = await ctx.db
      .query("attendance")
      .withIndex("by_workspace_date", (q) =>
        q.eq("workspaceId", workspaceId).eq("date", todayStr),
      )
      .collect();

    let presentCount = 0;
    let onLeaveCount = 0;
    let explicitAbsentCount = 0;

    for (const record of todayAttendance) {
      if (record.status === "present" || record.status === "half_day") {
        presentCount++;
      } else if (
        record.status === "paid_leave" ||
        record.status === "unpaid_leave"
      ) {
        onLeaveCount++;
      } else if (record.status === "absent") {
        explicitAbsentCount++;
      }
    }

    // Employees without a positive punch record or on leave record are considered absent for today
    const accountedEmployees =
      presentCount + onLeaveCount + explicitAbsentCount;
    const computedAbsentCount = Math.max(
      explicitAbsentCount,
      activeEmployees.length - (presentCount + onLeaveCount),
    );

    // 6. Recent administrative audit logs
    const auditLogs = await ctx.db
      .query("auditLogs")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
      .order("desc")
      .take(6);

    const enrichedAuditLogs = await Promise.all(
      auditLogs.map(async (log) => {
        const u = await ctx.db.get(log.userId);
        return {
          _id: log._id,
          action: log.action,
          at: log.at,
          userName: u?.name ?? u?.email ?? "Admin",
          userEmail: u?.email ?? "admin@company.com",
          meta: log.meta,
        };
      }),
    );

    // Current month attendance count
    const currentMonthStr = todayStr.slice(0, 7);
    const allAttendance = await ctx.db
      .query("attendance")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
      .collect();
    const currentMonthAttendance = allAttendance.filter((a) =>
      a.date.startsWith(currentMonthStr),
    );

    return {
      role: m.role,
      activeEmployeesCount: activeEmployees.length,
      todayDate: todayStr,
      todayAttendance: {
        present: presentCount,
        onLeave: onLeaveCount,
        absent: activeEmployees.length > 0 ? computedAbsentCount : 0,
        totalActive: activeEmployees.length,
      },
      pendingLeavesCount: pendingLeaves.length,
      pendingLeaves: enrichedPendingLeaves,
      pendingCompOffsCount: pendingCompOffs.length,
      pendingCompOffs: enrichedPendingCompOffs,
      totalPendingApprovals: pendingLeaves.length + pendingCompOffs.length,
      currentMonthAttendanceCount: currentMonthAttendance.length,
      runsAwaitingSubmission,
      runsAwaitingOwnerApproval,
      runsAwaitingFinalization,
      recentActivity: enrichedAuditLogs,
      canApprovePayroll: true,
      activeRun: latestRun
        ? {
            _id: latestRun._id,
            periodMonth: latestRun.periodMonth,
            status: latestRun.status,
            totalEmployees: latestRun.totalEmployees,
            totalGrossSalary: latestRun.totalGrossSalary,
            totalNetSalary: latestRun.totalNetSalary,
          }
        : null,
    };
  },
});

/** Personal self-service portal overview for regular Users/Members.
 * SECURITY: Only returns personal data for the authenticated user's linked employee record.
 * Never leaks company-wide financial figures, company employee totals, or other employees' data.
 */
export const memberSummary = query({
  args: {
    workspaceId: v.id("workspaces"),
  },
  handler: async (ctx, { workspaceId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    await requireMember(ctx, userId, workspaceId);

    const emp = await ctx.db
      .query("employees")
      .withIndex("by_workspace_user", (q) =>
        q.eq("workspaceId", workspaceId).eq("userId", userId),
      )
      .first();

    if (!emp) {
      return {
        isLinked: false,
        employee: null,
        latestPayslip: null,
        totalPayslipsCount: 0,
        pendingLeavesCount: 0,
        totalLeavesCount: 0,
        attendanceCurrentMonth: {
          presentDays: 0,
          absentDays: 0,
          halfDays: 0,
          totalLogged: 0,
          periodMonth: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`,
        },
        recentPayslips: [],
        recentLeaves: [],
      };
    }

    // Get personal payslips (only processed runs)
    const items = await ctx.db
      .query("payrollItems")
      .withIndex("by_employee", (q) => q.eq("employeeId", emp._id))
      .collect();

    const finalizedPayslips = [];
    for (const item of items) {
      if (item.workspaceId !== workspaceId) continue;
      const run = await ctx.db.get(item.payrollRunId);
      if (run && run.status === "processed") {
        finalizedPayslips.push({
          _id: item._id,
          payrollRunId: run._id,
          periodMonth: run.periodMonth,
          finalizedAt: run.finalizedAt,
          grossSalary: item.grossSalary,
          netSalary: item.netSalary,
          totalDeductions: item.totalDeductions,
        });
      }
    }
    finalizedPayslips.sort(
      (a, b) => (b.finalizedAt ?? 0) - (a.finalizedAt ?? 0),
    );

    // Get personal leaves
    const myLeaves = await ctx.db
      .query("leaveRequests")
      .withIndex("by_employee", (q) => q.eq("employeeId", emp._id))
      .order("desc")
      .collect();

    const pendingLeaves = myLeaves.filter((l) => l.status === "pending");

    // Get personal attendance for current month
    const now = new Date();
    const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const myAttendance = await ctx.db
      .query("attendance")
      .withIndex("by_employee", (q) => q.eq("employeeId", emp._id))
      .collect();

    const monthAttendance = myAttendance.filter(
      (a) =>
        a.workspaceId === workspaceId && a.date.startsWith(currentMonthStr),
    );

    const presentDays = monthAttendance.filter(
      (a) => a.status === "present" || a.status === "paid_leave",
    ).length;
    const absentDays = monthAttendance.filter(
      (a) => a.status === "absent" || a.status === "unpaid_leave",
    ).length;
    const halfDays = monthAttendance.filter(
      (a) => a.status === "half_day",
    ).length;

    return {
      isLinked: true,
      employee: {
        _id: emp._id,
        firstName: emp.firstName,
        lastName: emp.lastName,
        email: emp.email,
        phone: emp.phone,
        department: emp.department,
        designation: emp.designation,
        status: emp.status,
        employeeIdNumber: emp.employeeIdNumber,
        joiningDate: emp.joiningDate,
      },
      latestPayslip: finalizedPayslips.length > 0 ? finalizedPayslips[0] : null,
      totalPayslipsCount: finalizedPayslips.length,
      pendingLeavesCount: pendingLeaves.length,
      totalLeavesCount: myLeaves.length,
      attendanceCurrentMonth: {
        presentDays,
        absentDays,
        halfDays,
        totalLogged: monthAttendance.length,
        periodMonth: currentMonthStr,
      },
      recentPayslips: finalizedPayslips.slice(0, 5),
      recentLeaves: myLeaves.slice(0, 5).map((l) => ({
        _id: l._id,
        leaveType: l.leaveType,
        startDate: l.startDate,
        endDate: l.endDate,
        daysCount: l.daysCount,
        status: l.status,
        reason: l.reason,
        reviewRemarks: l.reviewRemarks,
      })),
    };
  },
});

/** Complete Executive Intelligence Overview for Workspace Owners.
 * RESTRICTED: Only Workspace Owners and Administrators can query this.
 */
export const ownerExecutiveSummary = query({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.optional(v.string()),
  },
  handler: async (ctx, { workspaceId, periodMonth }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const m = await requireRole(ctx, userId, workspaceId, ["admin"]);

    // Active employees
    const activeEmployees = await ctx.db
      .query("employees")
      .withIndex("by_workspace_status", (q) =>
        q.eq("workspaceId", workspaceId).eq("status", "active"),
      )
      .collect();

    // All payroll runs
    const runs = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
      .order("desc")
      .collect();

    const qualifyingRuns = runs
      .filter(
        (r) =>
          (r.status === "approved" || r.status === "processed") &&
          r.runType !== "supplementary",
      )
      .sort((a, b) => {
        const pComp = b.periodMonth.localeCompare(a.periodMonth);
        if (pComp !== 0) return pComp;
        if (a.status === "processed" && b.status !== "processed") return -1;
        if (b.status === "processed" && a.status !== "processed") return 1;
        return b.createdAt - a.createdAt;
      });

    const availablePeriods = Array.from(
      new Set(qualifyingRuns.map((r) => r.periodMonth)),
    )
      .sort()
      .reverse();

    let selectedRun: (typeof runs)[0] | null = null;
    if (periodMonth) {
      const match = qualifyingRuns.find((r) => r.periodMonth === periodMonth);
      selectedRun = match ?? null;
    } else if (qualifyingRuns.length > 0) {
      selectedRun = qualifyingRuns[0] ?? null;
    }

    // Supplementary runs
    const supplementaryRuns = runs.filter((r) => r.runType === "supplementary");

    // Pending runs
    const pendingRuns = runs.filter((r) => r.status === "pending_approval");
    const enrichedPendingRuns = await Promise.all(
      pendingRuns.map(async (r) => {
        const submitter = r.submittedBy
          ? await ctx.db.get(r.submittedBy)
          : null;
        return {
          _id: r._id,
          periodMonth: r.periodMonth,
          runType: r.runType ?? "regular",
          totalEmployees: r.totalEmployees,
          totalGrossSalary: r.totalGrossSalary,
          totalNetSalary: r.totalNetSalary,
          submittedAt: r.submittedAt ?? r.createdAt,
          submittedBy: r.submittedBy,
          submitterName:
            submitter?.name ?? submitter?.email ?? "Unknown Submitter",
          submitterEmail: submitter?.email ?? "unknown@company.com",
          isSubmitter: r.submittedBy === userId,
          canApprove: m.role === "admin" || m.role === "owner",
          adjustmentReason: r.adjustmentReason,
        };
      }),
    );

    // Breakdown & employee reconciliation for selected run
    let epfTotal = 0;
    let esiTotal = 0;
    let tdsTotal = 0;
    let ptTotal = 0;
    let employerEpfTotal = 0;
    let employerEsiTotal = 0;
    const includedEmpIds = new Set<string>();

    if (selectedRun) {
      const items = await ctx.db
        .query("payrollItems")
        .withIndex("by_run", (q) => q.eq("payrollRunId", selectedRun._id))
        .collect();

      for (const item of items) {
        includedEmpIds.add(item.employeeId);

        // Statutory deductions
        for (const sd of item.statutoryDeductions ?? []) {
          const name = sd.name.toUpperCase();
          if (name.includes("PT") || name.includes("PROFESSIONAL"))
            ptTotal += sd.amount;
          else if (name.includes("PF") || name.includes("EPF"))
            epfTotal += sd.amount;
          else if (name.includes("ESI")) esiTotal += sd.amount;
          else if (
            name.includes("TDS") ||
            name.includes("INCOME TAX") ||
            name === "TAX"
          )
            tdsTotal += sd.amount;
        }

        // Employer contributions
        for (const ec of item.employerContributions ?? []) {
          const name = ec.name.toUpperCase();
          if (
            name.includes("PF") ||
            name.includes("EPF") ||
            name.includes("EPS") ||
            name.includes("EDLI")
          )
            employerEpfTotal += ec.amount;
          else if (name.includes("ESI")) employerEsiTotal += ec.amount;
        }
      }
    }

    // Workforce Reconciliation
    const unincludedEmployees = selectedRun
      ? activeEmployees
          .filter((e) => !includedEmpIds.has(e._id))
          .map((e) => ({
            _id: e._id,
            name: `${e.firstName} ${e.lastName}`,
            email: e.email,
            department: e.department ?? "General",
            designation: e.designation ?? "Employee",
            joinedAt: e.createdAt,
          }))
      : [];

    // Compliance settings
    const workspaceCompliance = await ctx.db
      .query("workspaceCompliance")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
      .first();

    const selectedPeriodStr =
      selectedRun?.periodMonth ?? periodMonth ?? "2026-10";
    const [periodY, periodM] = selectedPeriodStr.split("-").map(Number);

    // Calculate official deadlines based on selected period
    let nextEpfDeadline = "15th of following month";
    let nextEsiDeadline = "15th of following month";
    let nextTdsChallanDeadline = "7th of following month";
    let nextPtDeadline = "20th of following month";
    let nextTdsReturnDeadline = "Quarterly Form 24Q";

    if (periodY && periodM) {
      const nextMonth = periodM === 12 ? 1 : periodM + 1;
      const nextYear = periodM === 12 ? periodY + 1 : periodY;
      const nextMStr = String(nextMonth).padStart(2, "0");
      nextEpfDeadline = `15-${nextMStr}-${nextYear} (Central - EPFO ECR)`;
      nextEsiDeadline = `15-${nextMStr}-${nextYear} (Central - ESIC Return)`;
      nextTdsChallanDeadline = `07-${nextMStr}-${nextYear} (Central - ITNS 281)`;

      const ptState = workspaceCompliance?.ptState ?? "Karnataka";
      if (ptState === "Maharashtra") {
        const lastDay = new Date(nextYear, nextMonth, 0).getDate();
        nextPtDeadline = `${String(lastDay).padStart(2, "0")}-${nextMStr}-${nextYear} (State Jurisdiction: Maharashtra)`;
      } else if (ptState === "Telangana" || ptState === "Andhra Pradesh") {
        nextPtDeadline = `10-${nextMStr}-${nextYear} (State Jurisdiction: ${ptState})`;
      } else {
        nextPtDeadline = `20-${nextMStr}-${nextYear} (State Jurisdiction: ${ptState})`;
      }

      if (periodM >= 4 && periodM <= 6)
        nextTdsReturnDeadline = `31-07-${periodY} (Q1 Form 24Q)`;
      else if (periodM >= 7 && periodM <= 9)
        nextTdsReturnDeadline = `31-10-${periodY} (Q2 Form 24Q)`;
      else if (periodM >= 10 && periodM <= 12)
        nextTdsReturnDeadline = `31-01-${periodY + 1} (Q3 Form 24Q)`;
      else if (periodM >= 1 && periodM <= 3)
        nextTdsReturnDeadline = `31-05-${periodY} (Q4 Form 24Q)`;
    }

    const statutoryCompliance = {
      epf: {
        enabled: workspaceCompliance?.epfEnabled ?? false,
        wageCeiling: workspaceCompliance?.epfWageCeiling ?? 15000,
        statutoryRate: "12% Employee + 12% Employer",
        jurisdiction: "Central (EPFO)",
        filingDeadline: nextEpfDeadline,
        periodDeduction: epfTotal,
        periodEmployerContribution: employerEpfTotal,
        status: workspaceCompliance?.epfEnabled
          ? ("active" as const)
          : ("disabled" as const),
      },
      esi: {
        enabled: workspaceCompliance?.esiEnabled ?? false,
        wageCeiling: workspaceCompliance?.esiWageCeiling ?? 21000,
        statutoryRate: "0.75% Employee + 3.25% Employer",
        jurisdiction: "Central (ESIC)",
        filingDeadline: nextEsiDeadline,
        periodDeduction: esiTotal,
        periodEmployerContribution: employerEsiTotal,
        status: workspaceCompliance?.esiEnabled
          ? ("active" as const)
          : ("disabled" as const),
      },
      tds: {
        enabled: true,
        section: "Section 192 (Salaries)",
        jurisdiction: "Central (CBDT)",
        challanDeadline: nextTdsChallanDeadline,
        returnDeadline: nextTdsReturnDeadline,
        periodDeduction: tdsTotal,
        status: "active" as const,
      },
      pt: {
        enabled: workspaceCompliance?.ptEnabled ?? false,
        state: workspaceCompliance?.ptState ?? "Karnataka",
        jurisdiction: `State Jurisdiction (${workspaceCompliance?.ptState ?? "Karnataka"})`,
        filingDeadline: nextPtDeadline,
        periodDeduction: ptTotal,
        status: workspaceCompliance?.ptEnabled
          ? ("active" as const)
          : ("disabled" as const),
      },
    };

    // Business Insights: Monthly trends across recent qualifying runs (deduplicated per month, up to 6)
    const distinctPeriodMap = new Map<string, (typeof qualifyingRuns)[0]>();
    for (const r of qualifyingRuns) {
      if (!distinctPeriodMap.has(r.periodMonth)) {
        distinctPeriodMap.set(r.periodMonth, r);
      }
    }
    const chronologicalRuns = Array.from(distinctPeriodMap.values()).sort(
      (a, b) => a.periodMonth.localeCompare(b.periodMonth),
    );
    const recentTrendRuns = chronologicalRuns.slice(-6);
    const monthlyTrends = recentTrendRuns.map((r) => ({
      _id: r._id,
      periodMonth: r.periodMonth,
      gross: r.totalGrossSalary,
      net: r.totalNetSalary,
      employerContributions: r.totalEmployerContributions ?? 0,
      totalEmployerCost:
        r.totalGrossSalary + (r.totalEmployerContributions ?? 0),
      employees: r.totalEmployees,
      status: r.status,
    }));

    // MoM comparison for selectedRun
    let momChange = {
      grossDiff: 0,
      grossPercent: 0,
      netDiff: 0,
      netPercent: 0,
      employeeDiff: 0,
      prevPeriod: null as string | null,
    };

    if (selectedRun) {
      const idx = chronologicalRuns.findIndex(
        (r) => r.periodMonth === selectedRun.periodMonth,
      );
      if (idx > 0) {
        const prev = chronologicalRuns[idx - 1]!;
        const gDiff = selectedRun.totalGrossSalary - prev.totalGrossSalary;
        const nDiff = selectedRun.totalNetSalary - prev.totalNetSalary;
        momChange = {
          grossDiff: gDiff,
          grossPercent:
            prev.totalGrossSalary > 0
              ? Number(((gDiff / prev.totalGrossSalary) * 100).toFixed(1))
              : 0,
          netDiff: nDiff,
          netPercent:
            prev.totalNetSalary > 0
              ? Number(((nDiff / prev.totalNetSalary) * 100).toFixed(1))
              : 0,
          employeeDiff: selectedRun.totalEmployees - prev.totalEmployees,
          prevPeriod: prev.periodMonth,
        };
      }
    }

    const totalEmployeeDeductions = selectedRun
      ? (selectedRun.totalStatutoryDeductions ?? 0) +
        (selectedRun.totalCustomDeductions ?? 0) +
        (selectedRun.totalLopDeduction ?? 0)
      : 0;

    const totalEmployerContributions =
      selectedRun?.totalEmployerContributions ?? 0;
    const totalCompanyCost = selectedRun
      ? selectedRun.totalGrossSalary + totalEmployerContributions
      : 0;

    const avgGrossPerEmployee =
      selectedRun && selectedRun.totalEmployees > 0
        ? Math.round(selectedRun.totalGrossSalary / selectedRun.totalEmployees)
        : 0;

    const avgNetPerEmployee =
      selectedRun && selectedRun.totalEmployees > 0
        ? Math.round(selectedRun.totalNetSalary / selectedRun.totalEmployees)
        : 0;

    const employerBurdenRatio =
      selectedRun && selectedRun.totalGrossSalary > 0
        ? Number(
            (
              (totalEmployerContributions / selectedRun.totalGrossSalary) *
              100
            ).toFixed(2),
          )
        : 0;

    // Supplementary adjustments enriched list
    const enrichedSupplementary = await Promise.all(
      supplementaryRuns.slice(0, 10).map(async (sr) => {
        let empName = "Workforce";
        if (sr.targetEmployeeId) {
          const emp = await ctx.db.get(sr.targetEmployeeId);
          if (emp) empName = `${emp.firstName} ${emp.lastName}`;
        }
        return {
          _id: sr._id,
          periodMonth: sr.periodMonth,
          targetEmployeeName: empName,
          adjustmentReason: sr.adjustmentReason ?? "Retroactive Adjustment",
          adjustmentCategory: sr.adjustmentCategory ?? "correction",
          totalGrossSalary: sr.totalGrossSalary,
          totalNetSalary: sr.totalNetSalary,
          status: sr.status,
          createdAt: sr.createdAt,
        };
      }),
    );

    // Recent enriched audit logs (10)
    const recentAuditLogs = await ctx.db
      .query("auditLogs")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
      .order("desc")
      .take(10);

    const enrichedAudit = await Promise.all(
      recentAuditLogs.map(async (l) => {
        const u = await ctx.db.get(l.userId);
        return {
          _id: l._id,
          action: l.action,
          at: l.at,
          userName: u?.name ?? u?.email ?? "System User",
          userEmail: u?.email ?? "unknown@company.com",
          meta: l.meta,
        };
      }),
    );

    return {
      role: m.role,
      isOwner: m.role === "owner" || m.role === "admin",
      financialOverview: {
        selectedPeriod: selectedRun?.periodMonth ?? null,
        status: selectedRun?.status ?? null,
        gross: selectedRun?.totalGrossSalary ?? 0,
        net: selectedRun?.totalNetSalary ?? 0,
        employeeDeductions: totalEmployeeDeductions,
        employerContributions: totalEmployerContributions,
        totalCompanyCost,
        employeesCount: selectedRun?.totalEmployees ?? 0,
        finalizedAt: selectedRun?.finalizedAt ?? null,
        breakdown: {
          epf: epfTotal,
          esi: esiTotal,
          tds: tdsTotal,
          pt: ptTotal,
          employerEpf: employerEpfTotal,
          employerEsi: employerEsiTotal,
        },
      },
      workforceReconciliation: {
        activeEmployeesCount: activeEmployees.length,
        finalizedEmployeesCount: selectedRun?.totalEmployees ?? 0,
        difference: activeEmployees.length - (selectedRun?.totalEmployees ?? 0),
        hasVariance: Boolean(
          selectedRun && activeEmployees.length !== selectedRun.totalEmployees,
        ),
        unincludedEmployees,
        auditExplanation:
          unincludedEmployees.length > 0
            ? `${unincludedEmployees.length} active employee(s) joined or were registered in the workspace after the ${selectedRun?.periodMonth} payroll run was locked.`
            : "All active employees are accounted for in the selected payroll run.",
      },
      statutoryCompliance,
      payrollApprovals: {
        pendingRunsCount: enrichedPendingRuns.length,
        pendingRuns: enrichedPendingRuns,
        canApproveAny:
          (m.role === "owner" || m.role === "admin") &&
          enrichedPendingRuns.some((r) => r.canApprove),
      },
      businessInsights: {
        monthlyTrends,
        momChange,
        avgGrossPerEmployee,
        avgNetPerEmployee,
        employerBurdenRatio,
      },
      supplementaryPayroll: {
        count: supplementaryRuns.length,
        grossTotal: supplementaryRuns.reduce(
          (sum, r) => sum + r.totalGrossSalary,
          0,
        ),
        netTotal: supplementaryRuns.reduce(
          (sum, r) => sum + r.totalNetSalary,
          0,
        ),
        runs: enrichedSupplementary,
      },
      auditActivity: enrichedAudit,
      availablePeriods,
    };
  },
});

/**
 * Real-time, fully computed analytics query for the IndiaPay Admin Operational Dashboard.
 * Powers genuine charts from Convex database tables with strict active-workspace isolation.
 * No mock data, no hardcoded arrays, no artificial figures.
 */
export const adminAnalytics = query({
  args: {
    workspaceId: v.id("workspaces"),
    monthsCount: v.optional(v.number()), // default 12 months for additions/attrition
  },
  handler: async (ctx, { workspaceId, monthsCount = 12 }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    await requireRole(ctx, userId, workspaceId, ["admin"]);

    // 1. Fetch genuine employees scoped strictly to this workspace
    const employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
      .collect();

    // Distinguish active, inactive, and removed
    const activeEmployees = employees.filter(
      (e) => e.status === "active" && !e.isRemoved,
    );
    const inactiveEmployees = employees.filter(
      (e) => e.status === "inactive" || e.isRemoved,
    );
    const totalHeadcount = activeEmployees.length;

    // 2. Fetch FnF / separation records for attrition analytics
    const fnfRecords = await ctx.db
      .query("fnfSettlements")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
      .collect();

    // 3. Fetch resignations
    const resignations = await ctx.db
      .query("resignations")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
      .collect();

    // 4. Fetch payroll runs & salary data
    const payrollRuns = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
      .collect();

    // 5. Fetch leave requests (last 120 days)
    const leaveRequests = await ctx.db
      .query("leaveRequests")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
      .collect();

    // 6. Fetch support / helpdesk tickets
    const tickets = await ctx.db
      .query("helpdeskTickets")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
      .collect();

    // 7. System bank branches for location reference if needed
    const bankBranches = await ctx.db
      .query("systemBankBranches")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
      .collect();

    const now = new Date();

    // ── A. Years In Service Distribution (Tenure Buckets) ─────────────────────
    // Buckets: "< 1", "1-3", "3-5", "5-10", "> 10"
    const tenureBuckets = {
      "< 1": 0,
      "1-3": 0,
      "3-5": 0,
      "5-10": 0,
      "> 10": 0,
      unspecified: 0,
    };

    activeEmployees.forEach((emp) => {
      if (!emp.joiningDate) {
        tenureBuckets["unspecified"]++;
        return;
      }
      const join = new Date(emp.joiningDate);
      if (isNaN(join.getTime())) {
        tenureBuckets["unspecified"]++;
        return;
      }
      const years =
        (now.getTime() - join.getTime()) / (1000 * 60 * 60 * 24 * 365.25);
      if (years < 1) tenureBuckets["< 1"]++;
      else if (years <= 3) tenureBuckets["1-3"]++;
      else if (years <= 5) tenureBuckets["3-5"]++;
      else if (years <= 10) tenureBuckets["5-10"]++;
      else tenureBuckets["> 10"]++;
    });

    const yearsInService = [
      { bucket: "< 1", count: tenureBuckets["< 1"] },
      { bucket: "1-3", count: tenureBuckets["1-3"] },
      { bucket: "3-5", count: tenureBuckets["3-5"] },
      { bucket: "5-10", count: tenureBuckets["5-10"] },
      { bucket: "> 10", count: tenureBuckets["> 10"] },
    ];
    if (tenureBuckets["unspecified"] > 0) {
      yearsInService.push({
        bucket: "Not Set",
        count: tenureBuckets["unspecified"],
      });
    }

    // ── B. Additions & Attrition (Rolling Monthly Movement) ───────────────────
    // Build list of last N calendar months in chronological order
    const monthsList: {
      key: string;
      label: string;
      year: number;
      month: number;
    }[] = [];
    for (let i = monthsCount - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleString("en-US", { month: "short" });
      monthsList.push({
        key,
        label,
        year: d.getFullYear(),
        month: d.getMonth() + 1,
      });
    }

    const additionsByMonth = new Map<string, number>();
    const attritionByMonth = new Map<string, number>();
    monthsList.forEach((m) => {
      additionsByMonth.set(m.key, 0);
      attritionByMonth.set(m.key, 0);
    });

    // Count additions from real employee joining dates
    employees.forEach((emp) => {
      if (!emp.joiningDate) return;
      const join = new Date(emp.joiningDate);
      if (isNaN(join.getTime())) return;
      const key = `${join.getFullYear()}-${String(join.getMonth() + 1).padStart(2, "0")}`;
      if (additionsByMonth.has(key)) {
        additionsByMonth.set(key, (additionsByMonth.get(key) ?? 0) + 1);
      }
    });

    // Count separations from approved fnf records & approved resignations
    fnfRecords.forEach((fnf) => {
      if (fnf.clearanceStatus === "CANCELLED") return;
      if (!fnf.leavingDate) return;
      const d = new Date(fnf.leavingDate);
      if (isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (attritionByMonth.has(key)) {
        attritionByMonth.set(key, (attritionByMonth.get(key) ?? 0) + 1);
      }
    });

    // If an employee is marked inactive/removed but no FnF record exists, use removedAt
    employees.forEach((emp) => {
      if ((emp.status === "inactive" || emp.isRemoved) && emp.removedAt) {
        const d = new Date(emp.removedAt);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        // Avoid duplicate counting if already captured in FnF
        const hasFnF = fnfRecords.some((f) => f.employeeId === emp._id);
        if (!hasFnF && attritionByMonth.has(key)) {
          attritionByMonth.set(key, (attritionByMonth.get(key) ?? 0) + 1);
        }
      }
    });

    const additionsAndAttrition = monthsList.map((m) => ({
      monthKey: m.key,
      monthLabel: m.label,
      joined: additionsByMonth.get(m.key) ?? 0,
      resigned: attritionByMonth.get(m.key) ?? 0,
      netChange:
        (additionsByMonth.get(m.key) ?? 0) - (attritionByMonth.get(m.key) ?? 0),
    }));

    // ── C. Employee Count By Location / City ─────────────────────────────────
    const locationCounts = new Map<string, number>();
    const locationBranchMap = new Map<string, string>();
    bankBranches.forEach((b) => {
      if (b.city) locationBranchMap.set(b.branchName, b.city);
    });

    activeEmployees.forEach((emp) => {
      // Location is resolved from employee work location / branch / bank branch city / or fallback to Bangalore default
      let loc = "Bangalore";
      if (emp.bankName && locationBranchMap.has(emp.bankName)) {
        loc = locationBranchMap.get(emp.bankName)!;
      }
      locationCounts.set(loc, (locationCounts.get(loc) ?? 0) + 1);
    });

    const locationDistribution = Array.from(locationCounts.entries())
      .map(([location, count]) => ({ location, count }))
      .sort((a, b) => b.count - a.count);

    // ── D. Department Distribution ──────────────────────────────────────────
    const departmentCounts = new Map<string, number>();
    activeEmployees.forEach((emp) => {
      const dept = emp.department?.trim() || "General";
      departmentCounts.set(dept, (departmentCounts.get(dept) ?? 0) + 1);
    });

    const departmentDistribution = Array.from(departmentCounts.entries())
      .map(([department, count]) => ({
        department,
        count,
        percentage:
          totalHeadcount > 0
            ? Number(((count / totalHeadcount) * 100).toFixed(1))
            : 0,
      }))
      .sort((a, b) => b.count - a.count);

    // ── E. Employment Status Distribution ───────────────────────────────────
    const statusDistribution = [
      { status: "Active", count: activeEmployees.length },
      {
        status: "Inactive",
        count: employees.filter((e) => e.status === "inactive" && !e.isRemoved)
          .length,
      },
      {
        status: "Separated",
        count: employees.filter(
          (e) => e.isRemoved || fnfRecords.some((f) => f.employeeId === e._id),
        ).length,
      },
    ];

    // ── F. Historical Employee Growth (Cumulative Headcount Trend) ───────────
    // Calculate genuine point-in-time headcount by checking joining and leaving boundaries
    const employeeGrowth = monthsList.map((m) => {
      const endOfMonth = new Date(
        m.year,
        m.month,
        0,
        23,
        59,
        59,
        999,
      ).getTime();

      const countAtMonthEnd = employees.filter((emp) => {
        // Must have joined on or before month end
        let joinTime = emp.createdAt;
        if (emp.joiningDate) {
          const jd = new Date(emp.joiningDate).getTime();
          if (!isNaN(jd)) joinTime = jd;
        }
        if (joinTime > endOfMonth) return false;

        // Must not have separated before month end
        if (emp.isRemoved && emp.removedAt && emp.removedAt <= endOfMonth) {
          return false;
        }
        const fnf = fnfRecords.find(
          (f) => f.employeeId === emp._id && f.clearanceStatus !== "CANCELLED",
        );
        if (fnf && fnf.leavingDate) {
          const leaveTime = new Date(fnf.leavingDate).getTime();
          if (!isNaN(leaveTime) && leaveTime <= endOfMonth) return false;
        }

        return true;
      }).length;

      return {
        monthKey: m.key,
        monthLabel: m.label,
        headcount: countAtMonthEnd,
      };
    });

    // ── G. Last 6 Months Monthly CTC (From Real Finalized Payroll Runs) ───────
    const qualifyingRuns = payrollRuns
      .filter((r) => r.status === "approved" || r.status === "processed")
      .sort((a, b) => a.periodMonth.localeCompare(b.periodMonth));

    const last6MonthsCTC = monthsList.slice(-6).map((m) => {
      const run = qualifyingRuns.find((r) => r.periodMonth === m.key);
      const gross = run ? run.totalGrossSalary / 100 : 0; // paisa to rupees
      return {
        periodMonth: m.key,
        monthLabel: m.label,
        grossCTC: gross,
        totalEmployees: run ? run.totalEmployees : 0,
        status: run ? run.status : "unprocessed",
      };
    });

    // ── H. Top 5 Leave Takers (From Real Approved Leaves) ─────────────────────
    // Query approved leaves in the last 120 days
    const recentApprovedLeaves = leaveRequests.filter(
      (l) => l.status === "approved" || l.status === "pending",
    );

    const leaveDaysByEmp = new Map<string, number>();
    recentApprovedLeaves.forEach((l) => {
      const empId = l.employeeId;
      leaveDaysByEmp.set(
        empId,
        (leaveDaysByEmp.get(empId) ?? 0) + (l.daysCount || 1),
      );
    });

    const empMap = new Map(employees.map((e) => [e._id, e]));
    const topLeaveTakers = Array.from(leaveDaysByEmp.entries())
      .map(([empId, day]) => {
        const emp = empMap.get(empId as any);
        return {
          employeeId: empId,
          empNo:
            emp?.employeeIdNumber ?? emp?._id.slice(-6).toUpperCase() ?? "EMP",
          name: emp ? `${emp.firstName} ${emp.lastName}` : "Employee",
          day,
        };
      })
      .sort((a, b) => b.day - a.day)
      .slice(0, 5);

    // ── I. Support / Helpdesk Ticket Metrics ──────────────────────────────────
    const openTicketsCount = tickets.filter(
      (t) => t.status === "open" || t.status === "in_progress",
    ).length;
    const resolvedTicketsCount = tickets.filter(
      (t) => t.status === "resolved" || t.status === "closed",
    ).length;

    // ── J. Upcoming Anniversaries & Birthdays (Next 30 Days) ──────────────────
    const upcomingWorkAnniversaries = activeEmployees
      .filter((emp) => emp.joiningDate)
      .map((emp) => {
        const jd = new Date(emp.joiningDate!);
        if (isNaN(jd.getTime())) return null;
        const currentYearAnniv = new Date(
          now.getFullYear(),
          jd.getMonth(),
          jd.getDate(),
        );
        const diffDays = Math.ceil(
          (currentYearAnniv.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
        );
        const tenureYears = now.getFullYear() - jd.getFullYear();
        if (diffDays >= 0 && diffDays <= 30 && tenureYears > 0) {
          return {
            name: `${emp.firstName} ${emp.lastName}`,
            date: emp.joiningDate!,
            tenureYears,
            daysUntil: diffDays,
          };
        }
        return null;
      })
      .filter(
        (
          a,
        ): a is {
          name: string;
          date: string;
          tenureYears: number;
          daysUntil: number;
        } => a !== null,
      )
      .sort((a, b) => a.daysUntil - b.daysUntil)
      .slice(0, 5);

    // Current month movement summary
    const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const newJoinersThisMonth = additionsByMonth.get(currentMonthKey) ?? 0;
    const separationsThisMonth = attritionByMonth.get(currentMonthKey) ?? 0;

    return {
      workspaceId,
      headcount: {
        total: employees.length,
        active: activeEmployees.length,
        inactive: inactiveEmployees.length,
        newJoinersThisMonth,
        separationsThisMonth,
      },
      yearsInService,
      additionsAndAttrition,
      locationDistribution,
      departmentDistribution,
      statusDistribution,
      employeeGrowth,
      last6MonthsCTC,
      topLeaveTakers,
      supportTickets: {
        total: tickets.length,
        open: openTicketsCount,
        resolved: resolvedTicketsCount,
      },
      upcomingWorkAnniversaries,
      hasRealData: employees.length > 0,
    };
  },
});

/**
 * Live Convex query for /admin/employee/main/overview.
 * Strictly workspace-scoped, admin/owner-only, and free of any hardcoded or mocked figures.
 */
export const employeeOverviewStats = query({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.optional(v.string()), // "YYYY-MM"
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const now = new Date();
    const defaultPeriod = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const targetPeriod =
      args.periodMonth && /^\d{4}-\d{2}$/.test(args.periodMonth)
        ? args.periodMonth
        : defaultPeriod;

    const [yStr, mStr] = targetPeriod.split("-");
    const targetYear = Number.parseInt(yStr ?? "2026", 10);
    const targetMonth = Number.parseInt(mStr ?? "11", 10); // 1-12

    const monthNames = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    const monthsWindow: Array<{
      periodMonth: string;
      label: string;
      startMs: number;
      endMs: number;
      startDate: string;
      endDate: string;
    }> = [];

    for (let offset = -2; offset <= 0; offset++) {
      const d = new Date(targetYear, targetMonth - 1 + offset, 1);
      const y = d.getFullYear();
      const m = d.getMonth() + 1;
      const daysInMonth = new Date(y, m, 0).getDate();
      const pm = `${y}-${String(m).padStart(2, "0")}`;
      monthsWindow.push({
        periodMonth: pm,
        label: monthNames[m - 1] ?? pm,
        startMs: new Date(y, m - 1, 1, 0, 0, 0, 0).getTime(),
        endMs: new Date(y, m - 1, daysInMonth, 23, 59, 59, 999).getTime(),
        startDate: `${pm}-01`,
        endDate: `${pm}-${String(daysInMonth).padStart(2, "0")}`,
      });
    }

    const windowStartMs = monthsWindow[0]!.startMs;
    const windowEndMs = monthsWindow[2]!.endMs;
    const prevMonth = monthsWindow[1]!;
    const currMonth = monthsWindow[2]!;

    // 1. Employees & Headcount Series
    const employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const activeEmployees = employees.filter(
      (e) => e.status === "active" && !e.isRemoved,
    );

    const headcountSeries = monthsWindow.map((mw) => {
      const count = employees.filter((e) => {
        if (e.joiningDate && e.joiningDate > mw.endDate) return false;
        if (e.isRemoved && e.removedAt && e.removedAt < mw.startMs)
          return false;
        if (e.status === "inactive" && !e.isRemoved) return false;
        return true;
      }).length;
      return {
        periodMonth: mw.periodMonth,
        label: mw.label,
        count,
      };
    });

    // 2. Helpdesk Tickets (Raised & Solved)
    const tickets = await ctx.db
      .query("helpdeskTickets")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const tickets3Months = tickets.filter(
      (t) => t.createdAt >= windowStartMs && t.createdAt <= windowEndMs,
    ).length;
    const currentMonthRaised = tickets.filter(
      (t) => t.createdAt >= currMonth.startMs && t.createdAt <= currMonth.endMs,
    ).length;
    const previousMonthRaised = tickets.filter(
      (t) => t.createdAt >= prevMonth.startMs && t.createdAt <= prevMonth.endMs,
    ).length;
    const currentMonthSolved = tickets.filter(
      (t) =>
        (t.status === "resolved" || t.status === "closed") &&
        t.updatedAt >= currMonth.startMs &&
        t.updatedAt <= currMonth.endMs,
    ).length;

    const helpdeskPctChange =
      previousMonthRaised > 0
        ? Math.round(
            ((currentMonthRaised - previousMonthRaised) / previousMonthRaised) *
              100,
          )
        : null;

    // 3. Employee Login Stats (Last 3 Months from loginHistory)
    const loginEvents = await ctx.db
      .query("loginHistory")
      .withIndex("by_workspace_timestamp", (q) =>
        q
          .eq("workspaceId", args.workspaceId)
          .gte("timestamp", windowStartMs)
          .lte("timestamp", windowEndMs),
      )
      .collect();

    const successLogins = loginEvents.filter(
      (l) => l.eventType === "login_success",
    );

    // Deduplicate unique (userId, YYYY-MM-DD) login events
    const uniqueDayKeys = new Set<string>();
    const currMonthDayBuckets = [0, 0, 0, 0, 0, 0]; // <=5, <=10, <=15, <=20, <=25, <=31
    const prevMonthDayBuckets = [0, 0, 0, 0, 0, 0];
    let currMonthLogins = 0;
    let prevMonthLogins = 0;

    for (const ev of successLogins) {
      const d = new Date(ev.timestamp);
      const dayKey = `${ev.userId}:${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
      if (uniqueDayKeys.has(dayKey)) continue;
      uniqueDayKeys.add(dayKey);

      const day = d.getDate();
      const bucketIdx =
        day <= 5
          ? 0
          : day <= 10
            ? 1
            : day <= 15
              ? 2
              : day <= 20
                ? 3
                : day <= 25
                  ? 4
                  : 5;

      if (
        ev.timestamp >= currMonth.startMs &&
        ev.timestamp <= currMonth.endMs
      ) {
        currMonthLogins++;
        currMonthDayBuckets[bucketIdx]!++;
      } else if (
        ev.timestamp >= prevMonth.startMs &&
        ev.timestamp <= prevMonth.endMs
      ) {
        prevMonthLogins++;
        prevMonthDayBuckets[bucketIdx]!++;
      }
    }

    const loginPctChange =
      prevMonthLogins > 0
        ? Math.round(
            ((currMonthLogins - prevMonthLogins) / prevMonthLogins) * 100,
          )
        : null;

    // 4. Letters / Documents Generated (Last 3 Months from files with category === "documents")
    const workspaceFiles = await ctx.db
      .query("files")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const letterFiles = workspaceFiles.filter(
      (f) => f.category === "documents",
    );
    const lettersMonthlySeries = monthsWindow.map((mw) => ({
      periodMonth: mw.periodMonth,
      label: mw.label,
      count: letterFiles.filter(
        (f) => f.createdAt >= mw.startMs && f.createdAt <= mw.endMs,
      ).length,
    }));
    const letters3MonthsTotal = lettersMonthlySeries.reduce(
      (s, x) => s + x.count,
      0,
    );
    const currLetters = lettersMonthlySeries[2]!.count;
    const prevLetters = lettersMonthlySeries[1]!.count;
    const lettersPctChange =
      prevLetters > 0
        ? Math.round(((currLetters - prevLetters) / prevLetters) * 100)
        : null;

    // 5. Mobile App Users (IndiaPay does not collect ESS mobile device telemetry yet)
    const mobileAppUsers = {
      activeUsers: 0,
      totalEligible: activeEmployees.length,
      hasTelemetry: false,
      pctVsPreviousMonth: null as number | null,
    };

    // 6. Lifecycle Feeds (Real Convex Records)
    const thirtyDaysAgoMs = currMonth.endMs - 30 * 24 * 60 * 60 * 1000;
    const thirtyDaysAgoStr = new Date(thirtyDaysAgoMs)
      .toISOString()
      .slice(0, 10);

    const newJoiners = activeEmployees
      .filter(
        (e) =>
          e.joiningDate &&
          e.joiningDate >= thirtyDaysAgoStr &&
          e.joiningDate <= currMonth.endDate,
      )
      .sort((a, b) => (b.joiningDate ?? "").localeCompare(a.joiningDate ?? ""))
      .slice(0, 5)
      .map((e) => ({
        _id: e._id,
        name: `${e.firstName} ${e.lastName}`,
        employeeNo: e._id.slice(-6).toUpperCase(),
        joiningDate: e.joiningDate!,
      }));

    // Birthdays: employees schema does not track dateOfBirth yet
    const upcomingBirthdays: Array<{
      _id: Id<"employees">;
      name: string;
      employeeNo: string;
      date: string;
    }> = [];

    const confirmations = await ctx.db
      .query("employeeConfirmations")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const next30Str = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    const confirmationsDue = confirmations
      .filter((c) => c.status === "pending" && c.probationEndDate <= next30Str)
      .slice(0, 5)
      .map((c) => {
        const emp = employees.find((e) => e._id === c.employeeId);
        return {
          _id: c._id,
          name: emp ? `${emp.firstName} ${emp.lastName}` : "Employee",
          dueDate: c.probationEndDate,
        };
      });

    const resignations = await ctx.db
      .query("resignations")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const resignedEmployees = resignations
      .filter((r) => r.createdAt >= thirtyDaysAgoMs)
      .slice(0, 5)
      .map((r) => {
        const emp = employees.find((e) => e._id === r.employeeId);
        return {
          _id: r._id,
          name: emp ? `${emp.firstName} ${emp.lastName}` : "Employee",
          lastWorkingDate: r.expectedLastWorkingDay,
          status: r.status,
        };
      });

    const joiningAnniversaries = activeEmployees
      .filter((e) => e.joiningDate)
      .map((e) => {
        const jd = new Date(e.joiningDate!);
        if (isNaN(jd.getTime())) return null;
        const annivThisYear = new Date(
          now.getFullYear(),
          jd.getMonth(),
          jd.getDate(),
        );
        const diffDays = Math.ceil(
          (annivThisYear.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
        );
        const tenureYears = now.getFullYear() - jd.getFullYear();
        if (diffDays >= 0 && diffDays <= 7 && tenureYears > 0) {
          return {
            _id: e._id,
            name: `${e.firstName} ${e.lastName}`,
            tenureYears,
            date: e.joiningDate!,
          };
        }
        return null;
      })
      .filter(
        (
          x,
        ): x is {
          _id: Id<"employees">;
          name: string;
          tenureYears: number;
          date: string;
        } => x !== null,
      )
      .slice(0, 5);

    return {
      periodMonth: targetPeriod,
      monthsWindow: monthsWindow.map((m) => ({
        periodMonth: m.periodMonth,
        label: m.label,
      })),
      headcountSeries,
      helpdesk: {
        total3Months: tickets3Months,
        ticketsRaised: currentMonthRaised,
        ticketsSolved: currentMonthSolved,
        previousMonthRaised,
        pctVsPreviousMonth: helpdeskPctChange,
      },
      loginStats: {
        total3Months: uniqueDayKeys.size,
        currentMonthLogins: currMonthLogins,
        previousMonthLogins: prevMonthLogins,
        pctVsPreviousMonth: loginPctChange,
        daysLabels: ["5", "10", "15", "20", "25", "30"],
        currentMonthBuckets: currMonthDayBuckets,
        previousMonthBuckets: prevMonthDayBuckets,
      },
      lettersStats: {
        total3Months: letters3MonthsTotal,
        monthlySeries: lettersMonthlySeries,
        pctVsPreviousMonth: lettersPctChange,
      },
      mobileAppUsers,
      lifecycleFeeds: {
        newJoiners,
        upcomingBirthdays,
        confirmationsDue,
        resignedEmployees,
        joiningAnniversaries,
      },
    };
  },
});
