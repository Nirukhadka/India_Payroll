"use client";

import { generatePayslipPdfBytes } from "@/lib/payslipPdfGenerator";
import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { Download, Search } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PayrollHeader } from "../../payroll-header";

export function PublishedInfoEmployeeViewer({
  title,
  mode,
}: {
  title: string;
  mode:
    | "payslip"
    | "ctc-payslip"
    | "reimb-payslip"
    | "ytd-summary"
    | "pf-statement"
    | "reimb-statement"
    | "loan-statement"
    | "it-statement"
    | "it-declaration"
    | "fbp-declaration";
}) {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;

  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );
  const runs = useQuery(
    api.payroll.listRuns,
    workspaceId ? { workspaceId } : "skip",
  );
  const [selectedEmpId, setSelectedEmpId] = useState("");
  const [periodMonth, setPeriodMonth] = useState("2026-11");
  const [fy, setFy] = useState("2026 - 2027");
  const [search, setSearch] = useState("");
  const reviewFbp = useMutation(api.fbp.reviewFbpDeclaration);
  const upsertFbpComponent = useMutation(api.fbp.upsertComponent);
  const [compCode, setCompCode] = useState("MEAL_VOUCHER");
  const [compName, setCompName] = useState("Meal Vouchers");
  const [compAnnualLimit, setCompAnnualLimit] = useState(26400);
  const [compMonthlyLimit, setCompMonthlyLimit] = useState(2200);

  const activeRun = (runs ?? []).find((r) => r.periodMonth === periodMonth);
  const runDetails = useQuery(
    api.payroll.getRunDetails,
    workspaceId && activeRun
      ? { workspaceId, payrollRunId: activeRun._id }
      : "skip",
  );
  const domainData = useQuery(
    api.publishedInfo.getPublishedInfoData,
    workspaceId && selectedEmpId
      ? {
          workspaceId,
          employeeId: selectedEmpId as any,
          periodMonth,
          financialYear: fy,
          mode,
        }
      : "skip",
  );

  const selectedEmp = (employees ?? []).find((e) => e._id === selectedEmpId);
  const empItem = (runDetails?.items ?? []).find(
    (it) => it.employeeId === selectedEmpId,
  );

  const handleDownloadPdf = () => {
    if (!selectedEmp) {
      toast.error("Please select an employee first.");
      return;
    }
    const itemAny = empItem as Record<string, unknown> | undefined;
    const bytes = generatePayslipPdfBytes([
      {
        companyName: "IndiaPay Enterprise Private Limited",
        companyAddress: "2ND AND 3RD FLOOR, HSR LAYOUT, BENGALURU, KARNATAKA 560102",
        documentTitle: `${title} — ${mode === "it-declaration" || mode === "fbp-declaration" || mode === "ytd-summary" || mode === "pf-statement" || mode === "it-statement" ? fy : periodMonth}`,
        periodLabel: periodMonth,
        name: `${selectedEmp.firstName} ${selectedEmp.lastName}`,
        designation: selectedEmp.designation ?? "Associate",
        department: selectedEmp.department ?? "General",
        location: "Bengaluru",
        effectiveWorkDays: (itemAny?.paidDays as number | undefined) ?? 30,
        lopDays: (itemAny?.lopDays as number | undefined) ?? 0,
        employeeNo:
          selectedEmp.employeeIdNumber ?? selectedEmp._id.slice(-6).toUpperCase(),
        bankName: selectedEmp.bankName ?? "",
        bankAccountNo: selectedEmp.bankAccountNumber ?? "",
        panNumber: "",
        pfNo: "",
        pfUan: "",
        earnings: [
          {
            label: "GROSS EARNINGS",
            master: empItem?.grossSalary ?? 0,
            amount: empItem?.grossSalary ?? 0,
          },
        ],
        deductions: [
          {
            label: "TOTAL DEDUCTIONS",
            amount: empItem?.totalDeductions ?? 0,
          },
        ],
        totalEarnings: empItem?.grossSalary ?? 0,
        totalDeductions: empItem?.totalDeductions ?? 0,
        netPay: empItem?.netSalary ?? 0,
      },
    ]);
    const blob = new Blob([bytes as BlobPart], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `IndiaPay_${mode}_${selectedEmp.employeeIdNumber ?? "EMP"}_${periodMonth}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${title} PDF.`);
  };

  const filteredEmployees = (employees ?? []).filter(
    (e) =>
      !search.trim() ||
      `${e.firstName} ${e.lastName}`.toLowerCase().includes(search.toLowerCase()) ||
      (e.employeeIdNumber ?? "").toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <PayrollHeader currentTab="published-info" currentSubTitle={title} />
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-16">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-slate-900">{title}</h2>
          <div className="flex items-center gap-2 text-xs">
            {(mode === "it-declaration" ||
              mode === "it-statement" ||
              mode === "fbp-declaration") && (
              <select
                value={fy}
                onChange={(e) => setFy(e.target.value)}
                className="rounded border border-slate-300 bg-white px-2.5 py-1.5 outline-none"
              >
                <option value="2026 - 2027">2026 - 2027</option>
                <option value="2025 - 2026">2025 - 2026</option>
              </select>
            )}
            <input
              type="month"
              value={periodMonth}
              onChange={(e) => setPeriodMonth(e.target.value)}
              className="rounded border border-slate-300 bg-white px-2.5 py-1 outline-none"
            />
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 rounded bg-[#3557CA] px-3 py-1.5 font-semibold text-white hover:bg-[#2a46a8] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" /> Download As PDF
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-4 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Select Employee"
              value={selectedEmpId}
              onChange={(e) => setSelectedEmpId(e.target.value)}
              className="w-72 rounded border border-slate-300 bg-white px-3 py-1.5 outline-none"
            >
              <option value="">select an employee...</option>
              {filteredEmployees.map((emp) => (
                <option key={emp._id} value={emp._id}>
                  {emp.firstName} {emp.lastName} (
                  {emp.employeeIdNumber ?? emp._id.slice(-6).toUpperCase()})
                </option>
              ))}
            </select>
            <div className="relative w-64">
              <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search by Emp No/ Name"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded border border-slate-300 pl-8 pr-3 py-1.5 outline-none"
              />
            </div>
          </div>

          {!selectedEmp ? (
            <div className="rounded border border-slate-200 bg-slate-50 p-10 text-center text-slate-500">
              Select an employee to view their {title} for {periodMonth}.
            </div>
          ) : (
            <div className="rounded border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div>
                  <div className="font-bold text-slate-900 text-sm">
                    {selectedEmp.firstName} {selectedEmp.lastName}
                  </div>
                  <div className="text-slate-500">
                    {selectedEmp.employeeIdNumber ?? selectedEmp._id.slice(-6).toUpperCase()} ·{" "}
                    {selectedEmp.department ?? "General"}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-slate-500">Period: {periodMonth}</div>
                  <div className="font-bold text-slate-900">
                    Net Pay: ₹{(empItem?.netSalary ?? 0).toLocaleString("en-IN")}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4 pt-1">
                <div>
                  <span className="text-slate-500">Gross Earnings:</span>{" "}
                  <span className="font-semibold">
                    ₹{(empItem?.grossSalary ?? 0).toLocaleString("en-IN")}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Total Deductions:</span>{" "}
                  <span className="font-semibold">
                    ₹{(empItem?.totalDeductions ?? 0).toLocaleString("en-IN")}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Status:</span>{" "}
                  <span className="font-semibold text-emerald-700">
                    {empItem ? "Finalized" : "No Run"}
                  </span>
                </div>
              </div>
              {mode === "ctc-payslip" && (
                <div className="border-t border-slate-100 pt-3 space-y-1">
                  <div className="font-semibold text-slate-800">
                    Annual CTC Breakdown (Effective Salary Structure)
                  </div>
                  {domainData?.latestSalary ? (
                    <div className="text-slate-600">
                      Monthly Gross: ₹{domainData.latestSalary.grossSalary.toLocaleString("en-IN")} ·{" "}
                      Annualized CTC: ₹{(domainData.latestSalary.grossSalary * 12).toLocaleString("en-IN")}
                    </div>
                  ) : (
                    <div className="text-slate-400">No salary structure assigned.</div>
                  )}
                </div>
              )}

              {(mode === "ytd-summary" || mode === "pf-statement" || mode === "it-statement") && (
                <div className="border-t border-slate-100 pt-3 space-y-2">
                  <div className="font-semibold text-slate-800">
                    FY {fy} Aggregation ({domainData?.fyItems.length ?? 0} Month(s))
                  </div>
                  {!domainData || domainData.fyItems.length === 0 ? (
                    <div className="text-slate-400">No finalized payroll runs in FY {fy}.</div>
                  ) : (
                    <table className="w-full text-left border border-slate-200">
                      <thead className="bg-slate-50 text-slate-600">
                        <tr>
                          <th className="px-2.5 py-1.5">Month</th>
                          <th className="px-2.5 py-1.5">Gross</th>
                          <th className="px-2.5 py-1.5">PF</th>
                          <th className="px-2.5 py-1.5">TDS</th>
                          <th className="px-2.5 py-1.5">Net Pay</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {domainData.fyItems.map((it) => (
                          <tr key={it.periodMonth}>
                            <td className="px-2.5 py-1.5">{it.periodMonth}</td>
                            <td className="px-2.5 py-1.5">₹{it.grossSalary.toLocaleString("en-IN")}</td>
                            <td className="px-2.5 py-1.5">₹{it.pfDeduction.toLocaleString("en-IN")}</td>
                            <td className="px-2.5 py-1.5">₹{it.tdsDeduction.toLocaleString("en-IN")}</td>
                            <td className="px-2.5 py-1.5 font-medium">₹{it.netSalary.toLocaleString("en-IN")}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {(mode === "reimb-payslip" || mode === "reimb-statement") && (
                <div className="border-t border-slate-100 pt-3 space-y-1">
                  <div className="font-semibold text-slate-800">
                    Reimbursement Claims ({domainData?.reimbursements.length ?? 0})
                  </div>
                  {!domainData || domainData.reimbursements.length === 0 ? (
                    <div className="text-slate-400">No reimbursement claims found.</div>
                  ) : (
                    domainData.reimbursements.map((r) => (
                      <div key={r._id} className="text-slate-600">
                        {r.category}: ₹{r.amount.toLocaleString("en-IN")} ({r.status})
                      </div>
                    ))
                  )}
                </div>
              )}

              {mode === "loan-statement" && (
                <div className="border-t border-slate-100 pt-3 space-y-1">
                  <div className="font-semibold text-slate-800">
                    Loan Ledger ({domainData?.loans.length ?? 0})
                  </div>
                  {!domainData || domainData.loans.length === 0 ? (
                    <div className="text-slate-400">No active or closed loans found.</div>
                  ) : (
                    domainData.loans.map((l) => (
                      <div key={l._id} className="text-slate-600">
                        {l.loanType} · Principal: ₹{l.principalAmount.toLocaleString("en-IN")} · Remaining: ₹{l.remainingBalance.toLocaleString("en-IN")} ({l.status})
                      </div>
                    ))
                  )}
                </div>
              )}

              {mode === "it-declaration" && (
                <div className="border-t border-slate-100 pt-3 space-y-1">
                  <div className="font-semibold text-slate-800">
                    IT Declarations ({domainData?.itDeclarations.length ?? 0})
                  </div>
                  {!domainData || domainData.itDeclarations.length === 0 ? (
                    <div className="text-slate-400">No declarations submitted for FY {fy}.</div>
                  ) : (
                    domainData.itDeclarations.map((d) => (
                      <div key={d._id} className="text-slate-600">
                        {d.financialYear} ({d.regime} regime) · Declared: ₹{d.totalDeclared.toLocaleString("en-IN")} · Status: {d.status}
                      </div>
                    ))
                  )}
                </div>
              )}

              {mode === "fbp-declaration" && (
                <div className="border-t border-slate-100 pt-3 space-y-3">
                  <div className="rounded border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                    <div className="font-semibold text-slate-800 text-xs">
                      Configure FBP Component
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <input
                        type="text"
                        placeholder="Code"
                        value={compCode}
                        onChange={(e) => setCompCode(e.target.value)}
                        className="w-32 rounded border border-slate-300 bg-white px-2 py-1"
                      />
                      <input
                        type="text"
                        placeholder="Component Name"
                        value={compName}
                        onChange={(e) => setCompName(e.target.value)}
                        className="w-44 rounded border border-slate-300 bg-white px-2 py-1"
                      />
                      <input
                        type="number"
                        placeholder="Annual Limit"
                        value={compAnnualLimit}
                        onChange={(e) => setCompAnnualLimit(Number(e.target.value) || 0)}
                        className="w-28 rounded border border-slate-300 bg-white px-2 py-1"
                      />
                      <input
                        type="number"
                        placeholder="Monthly Limit"
                        value={compMonthlyLimit}
                        onChange={(e) => setCompMonthlyLimit(Number(e.target.value) || 0)}
                        className="w-28 rounded border border-slate-300 bg-white px-2 py-1"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!workspaceId) return;
                          void upsertFbpComponent({
                            workspaceId,
                            code: compCode,
                            name: compName,
                            maxAnnualLimit: compAnnualLimit,
                            maxMonthlyLimit: compMonthlyLimit,
                            isActive: true,
                          })
                            .then(() => toast.success(`Saved FBP component ${compName}.`))
                            .catch((err) =>
                              toast.error(
                                err instanceof Error ? err.message : "Failed to save component.",
                              ),
                            );
                        }}
                        className="rounded bg-slate-800 px-3 py-1 text-xs font-medium text-white hover:bg-slate-900"
                      >
                        Save Component
                      </button>
                    </div>
                  </div>
                  <div className="font-semibold text-slate-800">
                    FBP Declarations ({domainData?.fbpDeclarations?.length ?? 0})
                  </div>
                  {!domainData || !domainData.fbpDeclarations || domainData.fbpDeclarations.length === 0 ? (
                    <div className="text-slate-400">No FBP declarations submitted for FY {fy}.</div>
                  ) : (
                    domainData.fbpDeclarations.map((f) => (
                      <div key={f._id} className="rounded border border-slate-200 p-2.5 space-y-1.5 bg-slate-50/50">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-slate-700">
                          <span className="font-medium">
                            FY {f.financialYear} · Declared: ₹{f.totalDeclared.toLocaleString("en-IN")} · Approved: ₹{f.totalApproved.toLocaleString("en-IN")}
                          </span>
                          <span className="rounded bg-slate-200 px-2 py-0.5 text-[11px] font-medium uppercase">
                            {f.status}
                          </span>
                        </div>
                        {f.items.length > 0 && (
                          <div className="text-[11px] text-slate-500">
                            {f.items.map((it) => `${it.componentName}: ₹${it.declaredAmount.toLocaleString("en-IN")}`).join(" · ")}
                          </div>
                        )}
                        {f.status === "submitted" && workspaceId && (
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                void reviewFbp({
                                  workspaceId,
                                  declarationId: f._id,
                                  decision: "approved",
                                  remarks: "Approved by Admin",
                                }).then(() => toast.success("FBP declaration approved."))
                              }
                              className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-700"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void reviewFbp({
                                  workspaceId,
                                  declarationId: f._id,
                                  decision: "rejected",
                                  remarks: "Rejected by Admin",
                                }).then(() => toast.success("FBP declaration rejected."))
                              }
                              className="rounded bg-rose-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-rose-700"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
