import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { query } from "./_generated/server";
import { requireRole } from "./orgs";
import { requireActiveSession } from "./sessions";

function getFyMonths(financialYear: string): string[] {
  const startYear = Number(financialYear.split("-")[0]?.trim()) || 2026;
  const months: string[] = [];
  for (let m = 4; m <= 12; m++) {
    months.push(`${startYear}-${String(m).padStart(2, "0")}`);
  }
  for (let m = 1; m <= 3; m++) {
    months.push(`${startYear + 1}-${String(m).padStart(2, "0")}`);
  }
  return months;
}

export const getPublishedInfoData = query({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
    periodMonth: v.string(),
    financialYear: v.string(),
    mode: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const emp = await ctx.db.get(args.employeeId);
    if (!emp || emp.workspaceId !== args.workspaceId) {
      throw new ConvexError("Employee not found in workspace");
    }

    const runs = await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const fyMonths = new Set(getFyMonths(args.financialYear));
    const finalizedStatuses = new Set(["finalized", "approved", "paid"]);
    const fyRunsByMonth = new Map<string, (typeof runs)[number]>();
    for (const r of runs) {
      if (fyMonths.has(r.periodMonth) && finalizedStatuses.has(r.status)) {
        const existing = fyRunsByMonth.get(r.periodMonth);
        if (!existing || r._creationTime > existing._creationTime) {
          fyRunsByMonth.set(r.periodMonth, r);
        }
      }
    }
    const fyRuns = Array.from(fyRunsByMonth.values());

    const fyItems: {
      periodMonth: string;
      grossSalary: number;
      totalDeductions: number;
      netSalary: number;
      pfDeduction: number;
      employerPf: number;
      epsContribution: number;
      tdsDeduction: number;
    }[] = [];

    for (const run of fyRuns) {
      const item = await ctx.db
        .query("payrollItems")
        .withIndex("by_run", (q) => q.eq("payrollRunId", run._id))
        .filter((q) => q.eq(q.field("employeeId"), args.employeeId))
        .first();
      if (item) {
        const itemAny = item as Record<string, unknown>;
        const statDeds = Array.isArray(item.statutoryDeductions)
          ? item.statutoryDeductions
          : [];
        const empContribs = Array.isArray(item.employerContributions)
          ? item.employerContributions
          : [];
        const pfFromArray = statDeds
          .filter((d) => /pf|epf/i.test(d.name ?? ""))
          .reduce((s, d) => s + (d.amount ?? 0), 0);
        const tdsFromArray = statDeds
          .filter((d) => /tds|income tax/i.test(d.name ?? ""))
          .reduce((s, d) => s + (d.amount ?? 0), 0);
        const employerPf = empContribs
          .filter((c) => /pf|epf/i.test(c.name ?? "") && !/eps/i.test(c.name ?? ""))
          .reduce((s, c) => s + (c.amount ?? 0), 0);
        const epsContribution = empContribs
          .filter((c) => /eps/i.test(c.name ?? ""))
          .reduce((s, c) => s + (c.amount ?? 0), 0);

        fyItems.push({
          periodMonth: run.periodMonth,
          grossSalary: item.grossSalary ?? 0,
          totalDeductions: item.totalDeductions ?? 0,
          netSalary: item.netSalary ?? 0,
          pfDeduction: pfFromArray || ((itemAny.pfDeduction as number | undefined) ?? 0),
          employerPf,
          epsContribution,
          tdsDeduction: tdsFromArray || ((itemAny.tdsDeduction as number | undefined) ?? 0),
        });
      }
    }
    fyItems.sort((a, b) => a.periodMonth.localeCompare(b.periodMonth));

    // Effective-dated salary structure for CTC Payslip
    const salaries = await ctx.db
      .query("salaries")
      .withIndex("by_employee_date", (q) => q.eq("employeeId", args.employeeId))
      .order("desc")
      .collect();
    const [pYear, pMonth] = args.periodMonth.split("-").map(Number);
    const periodEndMs =
      pYear && pMonth ? Date.UTC(pYear, pMonth, 0, 23, 59, 59, 999) : Date.now();
    const latestSalary =
      salaries.find((s) => (s.effectiveDate ?? 0) <= periodEndMs) ??
      salaries[salaries.length - 1] ??
      null;

    // Reimbursements
    const allReimbs = await ctx.db
      .query("reimbursementClaims")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const empReimbs = allReimbs.filter((r) => r.employeeId === args.employeeId);

    // Loans
    const allLoans = await ctx.db
      .query("loans")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const empLoans = allLoans.filter((l) => l.employeeId === args.employeeId);

    // IT Declarations
    const allItDecl = await ctx.db
      .query("taxDeclarations")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const empItDecl = allItDecl.filter((d) => d.employeeId === args.employeeId);

    // FBP Declarations
    const empFbpDecl = await ctx.db
      .query("fbpDeclarations")
      .withIndex("by_employee_fy", (q) =>
        q.eq("employeeId", args.employeeId).eq("financialYear", args.financialYear),
      )
      .collect();

    const monthSnapshot =
      fyItems.find((i) => i.periodMonth === args.periodMonth) ?? null;

    const itStatementSummary = {
      financialYear: args.financialYear,
      monthsCount: fyItems.length,
      totalGrossEarnings: fyItems.reduce((s, i) => s + i.grossSalary, 0),
      totalDeductions: fyItems.reduce((s, i) => s + i.totalDeductions, 0),
      totalTdsDeducted: fyItems.reduce((s, i) => s + i.tdsDeduction, 0),
    };

    return {
      monthSnapshot,
      fyItems,
      itStatementSummary,
      latestSalary,
      reimbursements: empReimbs.map((r) => {
        const rAny = r as Record<string, unknown>;
        const claimedAmount = (rAny.totalAmount as number | undefined) ?? 0;
        const approvedAmount = r.approvedAmount ?? 0;
        const paidAmount =
          String(r.status).toLowerCase() === "paid" || r.status === "SETTLED"
            ? approvedAmount
            : 0;
        return {
          _id: r._id,
          category: (rAny.category as string | undefined) ?? r.businessPurpose ?? "General",
          claimedAmount,
          approvedAmount,
          paidAmount,
          amount: approvedAmount || claimedAmount,
          status: r.status ?? "pending",
          createdAt: r.createdAt,
        };
      }),
      loans: empLoans.map((l) => {
        const lAny = l as Record<string, unknown>;
        const principalAmount = l.principalAmount ?? 0;
        const totalRepaid = l.totalRepaid ?? 0;
        return {
          _id: l._id,
          loanType: l.loanType ?? "Personal Loan",
          principalAmount,
          interestRatePercent: l.interestRatePercent ?? 0,
          tenureMonths: l.tenureMonths ?? 0,
          totalRepaid,
          emiAmount: l.monthlyEmiAmount ?? (lAny.emiAmount as number | undefined) ?? 0,
          remainingBalance:
            l.outstandingPrincipal ?? Math.max(0, principalAmount - totalRepaid),
          status: l.status ?? "active",
        };
      }),
      itDeclarations: empItDecl.map((d) => {
        const dAny = d as Record<string, unknown>;
        const ch6a = (dAny.chapter6A as Record<string, number | undefined> | undefined) ?? {};
        return {
          _id: d._id,
          financialYear: d.financialYear ?? args.financialYear,
          regime: d.regime ?? "new",
          status: d.status ?? "draft",
          section80C: ch6a.section80C ?? 0,
          section80D: ch6a.section80D ?? 0,
          section80E: ch6a.section80E ?? 0,
          hraRentPaid: (dAny.hraRentPaid as number | undefined) ?? 0,
          proofCount: Array.isArray(d.proofs) ? d.proofs.length : 0,
          totalDeclared: (dAny.totalDeclaredAmount as number | undefined) ?? 0,
          approvedAmount: (dAny.approvedAmount as number | undefined) ?? 0,
          reviewedAt: (dAny.reviewedAt as number | undefined) ?? null,
        };
      }),
      fbpDeclarations: empFbpDecl.map((f) => ({
        _id: f._id,
        financialYear: f.financialYear,
        status: f.status,
        totalDeclared: f.totalDeclared,
        totalApproved: f.totalApproved ?? 0,
        items: f.items,
        remarks: f.remarks ?? null,
        reviewedAt: f.reviewedAt ?? null,
      })),
    };
  },
});
