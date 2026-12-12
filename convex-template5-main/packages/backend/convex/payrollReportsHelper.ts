// ═════════════════════════════════════════════════════════════════════════════
// INDIA PAY — BATCH R3: PAYROLL REPORTS CALCULATION ENGINE
// Every figure comes from the DB: payrollRuns/payrollItems for the period,
// else the employee's salary record (with statutory EPF/ESI rules applied).
// Nothing is invented: missing data yields 0 / null / no rows.
// ═════════════════════════════════════════════════════════════════════════════

import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";

type Emp = Doc<"employees">;
type Item = Doc<"payrollItems">;
type Run = Doc<"payrollRuns">;
type Salary = Doc<"salaries">;

export interface PayrollReportContext {
  workspaceId: Id<"workspaces">;
  isAdmin: boolean;
  periodMonth?: string;
  department?: string;
  employeeId?: Id<"employees">;
  employeeFilter?: string;
  statusFilter?: string;
}

type Line = { name: string; amount: number };

const findAmount = (lines: Line[] | undefined, match: (n: string) => boolean) =>
  lines?.find((l) => match(l.name.toLowerCase()))?.amount ?? 0;
const isPf = (n: string) => n.includes("pf");
const isEsi = (n: string) => n.includes("esi");
const isPt = (n: string) => n === "pt" || n.includes("professional");
const isHra = (n: string) => n.includes("hra") || n.includes("house rent");
const isConveyance = (n: string) => n.includes("conveyance");

const empCode = (emp: Emp | undefined, fallbackId: string) =>
  emp?.employeeIdNumber ?? fallbackId.slice(-6).toUpperCase();
const empName = (emp: Emp | undefined) => (emp ? `${emp.firstName} ${emp.lastName}` : "Employee");
const mask = (acct?: string) => (acct ? `••••${acct.slice(-4)}` : null);

/** Latest payroll run for the period (or the latest run overall when no period is given). */
async function findRun(ctx: QueryCtx, workspaceId: Id<"workspaces">, periodMonth?: string) {
  if (periodMonth) {
    return await ctx.db
      .query("payrollRuns")
      .withIndex("by_workspace_period", (q) =>
        q.eq("workspaceId", workspaceId).eq("periodMonth", periodMonth),
      )
      .order("desc")
      .first();
  }
  return await ctx.db
    .query("payrollRuns")
    .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
    .order("desc")
    .first();
}

async function runItems(ctx: QueryCtx, run: Run | null | undefined): Promise<Item[]> {
  if (!run) return [];
  return await ctx.db
    .query("payrollItems")
    .withIndex("by_run", (q) => q.eq("payrollRunId", run._id))
    .collect();
}

async function loadEmployees(ctx: QueryCtx, pCtx: PayrollReportContext, activeOnly = false) {
  let employees = await ctx.db
    .query("employees")
    .withIndex("by_workspace", (q) => q.eq("workspaceId", pCtx.workspaceId))
    .collect();
  if (activeOnly) employees = employees.filter((e) => e.status === "active");
  if (pCtx.department && pCtx.department !== "All") {
    employees = employees.filter((e) => e.department === pCtx.department);
  }
  if (pCtx.employeeId) {
    employees = employees.filter((e) => e._id === pCtx.employeeId);
  }
  return employees;
}

async function salaryMapFor(ctx: QueryCtx, workspaceId: Id<"workspaces">) {
  const salaries = await ctx.db
    .query("salaries")
    .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
    .collect();
  // keep the latest effective salary per employee
  const map = new Map<string, Salary>();
  for (const s of salaries) {
    const prev = map.get(s.employeeId);
    if (!prev || s.effectiveDate >= prev.effectiveDate) map.set(s.employeeId, s);
  }
  return map;
}

/** Figures for one employee: payroll item if processed, else salary record + statutory rules. */
function figures(item: Item | undefined | null, sal: Salary | undefined) {
  if (item) {
    const basic = item.basicSalary ?? 0;
    const gross = item.grossSalary ?? 0;
    return {
      basic,
      gross,
      hra: findAmount(item.allowances, isHra),
      conveyance: findAmount(item.allowances, isConveyance),
      epf: findAmount(item.statutoryDeductions, isPf),
      esi: findAmount(item.statutoryDeductions, isEsi),
      pt: findAmount(item.statutoryDeductions, isPt),
      loan: item.totalLoanDeductions ?? 0,
      reimbursements: item.totalReimbursements ?? 0,
      totalDeductions: item.totalDeductions ?? 0,
      net: item.netSalary ?? 0,
    };
  }
  const basic = sal?.basicSalary ?? 0;
  const gross = sal?.grossSalary ?? basic;
  const epf = basic > 0 ? Math.round(Math.min(basic, 15000) * 0.12) : 0;
  const esi = gross > 0 && gross <= 21000 ? Math.round(gross * 0.0075) : 0;
  const pt = findAmount(sal?.deductions, isPt);
  const totalDeductions = epf + esi + pt;
  return {
    basic,
    gross,
    hra: findAmount(sal?.allowances, isHra),
    conveyance: findAmount(sal?.allowances, isConveyance),
    epf,
    esi,
    pt,
    loan: 0,
    reimbursements: 0,
    totalDeductions,
    net: Math.max(0, gross - totalDeductions),
  };
}

// 1. SALARY REGISTER
// biome-ignore lint/suspicious/noExplicitAny: signature kept for reports.ts callers
export async function calculateSalaryRegister(anyCtx: any, pCtx: PayrollReportContext) {
  const ctx = anyCtx as QueryCtx;
  const run = await findRun(ctx, pCtx.workspaceId, pCtx.periodMonth);
  const periodMonth = pCtx.periodMonth ?? run?.periodMonth ?? null;
  const items = await runItems(ctx, run);
  const employees = await loadEmployees(ctx, pCtx);
  const itemsMap = new Map(items.map((it) => [it.employeeId, it]));
  const salaryMap = items.length === 0 ? await salaryMapFor(ctx, pCtx.workspaceId) : new Map();

  return employees.map((emp) => {
    const f = figures(itemsMap.get(emp._id), salaryMap.get(emp._id));
    return {
      employeeCode: empCode(emp, emp._id),
      employeeName: empName(emp),
      department: emp.department ?? null,
      designation: emp.designation ?? null,
      periodMonth,
      bankName: pCtx.isAdmin ? emp.bankName || null : "Restricted",
      bankAccount: pCtx.isAdmin ? mask(emp.bankAccountNumber) : "Restricted",
      ifsc: pCtx.isAdmin ? emp.ifscCode || null : "Restricted",
      pan: pCtx.isAdmin ? emp.pan || null : emp.pan ? `•••••${emp.pan.slice(-4)}` : null,
      uan: emp.uan || null,
      basicSalary: Math.round(f.basic),
      hra: Math.round(f.hra),
      conveyance: Math.round(f.conveyance),
      specialAllowance: Math.round(Math.max(0, f.gross - f.basic - f.hra - f.conveyance)),
      grossSalary: Math.round(f.gross),
      epfDeduction: Math.round(f.epf),
      esiDeduction: Math.round(f.esi),
      ptDeduction: Math.round(f.pt),
      loanDeduction: Math.round(f.loan),
      totalDeductions: Math.round(f.totalDeductions),
      reimbursements: Math.round(f.reimbursements),
      netSalary: Math.round(f.net),
      status: emp.status?.toUpperCase() ?? null,
    };
  });
}

// 2. PAYMENT REGISTER
// biome-ignore lint/suspicious/noExplicitAny: signature kept for reports.ts callers
export async function calculatePaymentRegister(anyCtx: any, pCtx: PayrollReportContext) {
  const ctx = anyCtx as QueryCtx;
  const run = await findRun(ctx, pCtx.workspaceId, pCtx.periodMonth);
  const items = await runItems(ctx, run);
  const employees = await loadEmployees(ctx, pCtx);
  const empMap = new Map<string, Emp>(employees.map((e) => [e._id, e]));

  const row = (emp: Emp | undefined, refId: string, net: number, status: string, date: string | null) => ({
    paymentReference: run ? `PAY-${run.periodMonth.replace("-", "")}-${refId.slice(-4).toUpperCase()}` : null,
    employeeCode: empCode(emp, refId),
    employeeName: empName(emp),
    paymentMethod: emp?.bankAccountNumber ? "BANK_TRANSFER" : "CHEQUE",
    bankName: pCtx.isAdmin ? emp?.bankName || null : "Restricted",
    bankAccount: pCtx.isAdmin ? mask(emp?.bankAccountNumber) : "Restricted",
    ifsc: pCtx.isAdmin ? emp?.ifscCode || null : "Restricted",
    accountNumberMasked: mask(emp?.bankAccountNumber),
    netPayable: Math.round(net),
    paymentStatus: status,
    disbursementDate: date,
  });

  if (items.length === 0) {
    const salaryMap = await salaryMapFor(ctx, pCtx.workspaceId);
    return employees.map((emp) =>
      row(emp, emp._id, figures(null, salaryMap.get(emp._id)).net, "PENDING_RUN_FINALIZATION", null),
    );
  }

  return items
    .filter((it) => empMap.has(it.employeeId))
    .map((it) =>
      row(
        empMap.get(it.employeeId),
        it._id,
        it.netSalary,
        it.paymentStatus ?? (run?.status === "processed" ? "PAID" : "AUTHORIZED"),
        run?.endDate ?? null,
      ),
    );
}

// 3. BANK TRANSFER STATEMENT / ADVISE
// biome-ignore lint/suspicious/noExplicitAny: signature kept for reports.ts callers
export async function calculateBankTransferStatement(anyCtx: any, pCtx: PayrollReportContext) {
  const ctx = anyCtx as QueryCtx;
  const run = await findRun(ctx, pCtx.workspaceId, pCtx.periodMonth);
  const periodMonth = pCtx.periodMonth ?? run?.periodMonth ?? "";
  const items = await runItems(ctx, run);
  const employees = await loadEmployees(ctx, pCtx, true);
  const itemsMap = new Map(items.map((it) => [it.employeeId, it]));
  const salaryMap = items.length === 0 ? await salaryMapFor(ctx, pCtx.workspaceId) : new Map();
  const approved = run && ["approved", "processed", "finalized", "locked"].includes(run.status);

  const list = items.length > 0 ? employees.filter((e) => itemsMap.has(e._id)) : employees;
  return list.map((emp, idx) => ({
    slNo: idx + 1,
    beneficiaryName: empName(emp),
    accountNumber: pCtx.isAdmin ? emp.bankAccountNumber || null : mask(emp.bankAccountNumber),
    ifscCode: emp.ifscCode || null,
    bankName: emp.bankName || null,
    netTransferAmount: Math.round(figures(itemsMap.get(emp._id), salaryMap.get(emp._id)).net),
    narrative: `Salary for ${periodMonth}`,
    isApprovedRun: Boolean(approved),
    status: approved ? "READY_FOR_NEFT_BATCH" : "ESTIMATE — NOT APPROVED FOR PAYMENT",
  }));
}

// 4. PAYROLL SUMMARY (department-wise totals)
// biome-ignore lint/suspicious/noExplicitAny: signature kept for reports.ts callers
export async function calculatePayrollSummary(anyCtx: any, pCtx: PayrollReportContext) {
  const ctx = anyCtx as QueryCtx;
  const run = await findRun(ctx, pCtx.workspaceId, pCtx.periodMonth);
  const periodMonth = pCtx.periodMonth ?? run?.periodMonth ?? null;
  const items = await runItems(ctx, run);
  const employees = await loadEmployees(ctx, pCtx);
  const itemsMap = new Map(items.map((it) => [it.employeeId, it]));
  const salaryMap = items.length === 0 ? await salaryMapFor(ctx, pCtx.workspaceId) : new Map();

  type Group = {
    department: string;
    headcount: number;
    periodMonth: string | null;
    grossWages: number;
    epfDeduction: number;
    esiDeduction: number;
    ptDeduction: number;
    totalDeductions: number;
    netSalaryPayout: number;
    employerPayrollCost: number;
  };
  const groups = new Map<string, Group>();
  for (const emp of employees) {
    const item = itemsMap.get(emp._id);
    const sal = salaryMap.get(emp._id);
    if (items.length > 0 ? !item : !sal) continue;
    const f = figures(item, sal);
    const dept = emp.department || "Not Assigned";
    const g: Group = groups.get(dept) ?? {
      department: dept,
      headcount: 0,
      periodMonth,
      grossWages: 0,
      epfDeduction: 0,
      esiDeduction: 0,
      ptDeduction: 0,
      totalDeductions: 0,
      netSalaryPayout: 0,
      employerPayrollCost: 0,
    };
    g.headcount += 1;
    g.grossWages += Math.round(f.gross);
    g.epfDeduction += Math.round(f.epf);
    g.esiDeduction += Math.round(f.esi);
    g.ptDeduction += Math.round(f.pt);
    g.totalDeductions += Math.round(f.totalDeductions);
    g.netSalaryPayout += Math.round(f.net);
    g.employerPayrollCost += Math.round(f.gross + (item?.totalEmployerContributions ?? 0));
    groups.set(dept, g);
  }
  return [...groups.values()];
}

// 5. PAYROLL VARIANCE / DIFFERENCES (current run vs previous run)
// biome-ignore lint/suspicious/noExplicitAny: signature kept for reports.ts callers
export async function calculatePayrollVariance(anyCtx: any, pCtx: PayrollReportContext) {
  const ctx = anyCtx as QueryCtx;
  const current = await findRun(ctx, pCtx.workspaceId, pCtx.periodMonth);
  if (!current) return [];
  const runs = await ctx.db
    .query("payrollRuns")
    .withIndex("by_workspace", (q) => q.eq("workspaceId", pCtx.workspaceId))
    .collect();
  const previous = runs
    .filter((r) => r.periodMonth < current.periodMonth)
    .sort((a, b) => (a.periodMonth < b.periodMonth ? 1 : -1))[0];

  const currItems = await runItems(ctx, current);
  const prevItems = await runItems(ctx, previous);
  const prevMap = new Map(prevItems.map((it) => [it.employeeId, it]));
  const employees = await loadEmployees(ctx, pCtx);
  const empMap = new Map<string, Emp>(employees.map((e) => [e._id, e]));

  return currItems
    .filter((it) => empMap.has(it.employeeId))
    .map((it) => {
      const emp = empMap.get(it.employeeId);
      const prev = prevMap.get(it.employeeId);
      const prevGross = prev?.grossSalary ?? 0;
      const prevNet = prev?.netSalary ?? 0;
      return {
        employeeCode: empCode(emp, it.employeeId),
        employeeName: empName(emp),
        department: emp?.department ?? null,
        previousPeriod: previous?.periodMonth ?? null,
        currentPeriod: current.periodMonth,
        previousGross: Math.round(prevGross),
        currentGross: Math.round(it.grossSalary),
        grossVariance: Math.round(it.grossSalary - prevGross),
        previousNet: Math.round(prevNet),
        currentNet: Math.round(it.netSalary),
        netVariance: Math.round(it.netSalary - prevNet),
        explanation: !prev ? "New in current period" : it.grossSalary === prevGross ? "No Change" : "Gross changed",
      };
    });
}

// 6. PAYROLL JOURNAL VOUCHER (JV) — aggregated from the period's payroll items
// biome-ignore lint/suspicious/noExplicitAny: signature kept for reports.ts callers
export async function calculatePayrollJV(anyCtx: any, pCtx: PayrollReportContext) {
  const ctx = anyCtx as QueryCtx;
  const run = await findRun(ctx, pCtx.workspaceId, pCtx.periodMonth);
  const items = await runItems(ctx, run);
  if (!run || items.length === 0) return [];
  const employees = await loadEmployees(ctx, pCtx);
  const ids = new Set(employees.map((e) => e._id));
  const scoped = items.filter((it) => ids.has(it.employeeId));
  if (scoped.length === 0) return [];
  const period = run.periodMonth;

  const debit = new Map<string, number>();
  const credit = new Map<string, number>();
  const add = (m: Map<string, number>, k: string, v: number) => {
    if (v) m.set(k, (m.get(k) ?? 0) + v);
  };
  for (const it of scoped) {
    add(debit, "Basic Salary", it.basicSalary ?? 0);
    for (const a of it.allowances ?? []) add(debit, a.name, a.amount);
    for (const c of it.employerContributions ?? []) {
      add(debit, `${c.name} (Employer Contribution)`, c.amount);
      add(credit, `${c.name} Payable (Employer)`, c.amount);
    }
    add(debit, "Reimbursements", it.totalReimbursements ?? 0);
    add(credit, "Loss of Pay", it.lopDeduction ?? 0);
    for (const d of it.statutoryDeductions ?? []) add(credit, `${d.name} Payable`, d.amount);
    for (const d of it.customDeductions ?? []) add(credit, d.name, d.amount);
    add(credit, "Loan Recovery", it.totalLoanDeductions ?? 0);
    add(credit, "Salaries Payable", it.netSalary ?? 0);
  }

  return [
    ...[...debit].map(([head, amt]) => ({
      accountHead: head,
      debitAmount: Math.round(amt),
      creditAmount: 0,
      narration: `${head} for ${period}`,
    })),
    ...[...credit].map(([head, amt]) => ({
      accountHead: head,
      debitAmount: 0,
      creditAmount: Math.round(amt),
      narration: `${head} for ${period}`,
    })),
  ];
}

// 7. LOAN DEDUCTION REPORT
// biome-ignore lint/suspicious/noExplicitAny: signature kept for reports.ts callers
export async function calculateLoanDeductions(anyCtx: any, pCtx: PayrollReportContext) {
  const ctx = anyCtx as QueryCtx;
  const { workspaceId, periodMonth } = pCtx;

  const loans = await ctx.db
    .query("loans")
    .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
    .collect();
  if (loans.length === 0) return [];

  const employees = await loadEmployees(ctx, pCtx);
  const empMap = new Map<string, Emp>(employees.map((e) => [e._id, e]));

  return loans
    .filter((loan) => empMap.has(loan.employeeId))
    .map((loan) => {
      const emp = empMap.get(loan.employeeId);
      return {
        loanId: loan._id,
        employeeCode: empCode(emp, loan.employeeId),
        employeeName: empName(emp),
        loanType: loan.loanType,
        principalAmount: loan.principalAmount,
        interestRatePercent: loan.interestRatePercent,
        monthlyEmiAmount: loan.monthlyEmiAmount,
        outstandingPrincipal: loan.outstandingPrincipal,
        deductionPeriod: periodMonth ?? null,
        status: loan.status,
      };
    });
}

// 8. REIMBURSEMENT SUMMARY REPORT
// biome-ignore lint/suspicious/noExplicitAny: signature kept for reports.ts callers
export async function calculateReimbursementSummary(anyCtx: any, pCtx: PayrollReportContext) {
  const ctx = anyCtx as QueryCtx;
  const claims = await ctx.db
    .query("reimbursementClaims")
    .withIndex("by_workspace", (q) => q.eq("workspaceId", pCtx.workspaceId))
    .collect();

  const employees = await loadEmployees(ctx, pCtx);
  const empMap = new Map<string, Emp>(employees.map((e) => [e._id, e]));

  return claims
    .filter((c) => empMap.has(c.employeeId))
    .map((c) => {
      const emp = empMap.get(c.employeeId);
      return {
        claimNumber: c.claimNumber,
        employeeCode: empCode(emp, c.employeeId),
        employeeName: empName(emp),
        categoryCode: c.categoryCode,
        expenseDate: c.expenseDate,
        taxTreatment: c.taxTreatment,
        claimedAmount: c.claimAmount ?? 0,
        approvedAmount: c.approvedAmount ?? c.claimAmount ?? 0,
        status: c.status,
        settledInRun: c.settledInPayrollRunId ? String(c.settledInPayrollRunId) : "None",
      };
    });
}
