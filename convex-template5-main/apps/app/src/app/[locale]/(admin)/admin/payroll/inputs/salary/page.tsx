"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { calculateStatutoryBreakdown } from "@v1/backend/convex/statutoryEngine";
import { useMutation, useQuery } from "convex/react";
import { MinusSquare, PlusSquare, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { PayrollHeader } from "../../payroll-header";

function formatInr(amount: number): string {
  return amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDateDisplay(iso?: string | number): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export default function PayrollInputsSalaryPage() {
  const router = useRouter();
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;

  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );

  const [showHelp, setShowHelp] = useState(true);
  const [employeeType, setEmployeeType] = useState<"current" | "all" | "separated">("current");
  const [search, setSearch] = useState("");
  const [selectedEmpId, setSelectedEmpId] = useState<Id<"employees"> | null>(null);
  const [componentSearch, setComponentSearch] = useState("");
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    "NET PAY": true,
    "CALCULATION FIELDS": true,
  });
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [processingPayroll, setProcessingPayroll] = useState(false);
  const currentPeriodMonth = useMemo(() => new Date().toISOString().slice(0, 7), []);
  const payrollRuns = useQuery(api.payroll.listRuns, workspaceId ? { workspaceId } : "skip");
  const createPayrollRun = useMutation(api.payroll.createRun);
  const activeRun = useMemo(
    () => (payrollRuns ?? []).find((r) => r.periodMonth === currentPeriodMonth && r.runType !== "supplementary"),
    [payrollRuns, currentPeriodMonth],
  );
  const lastProcessedAt = activeRun
    ? new Date(activeRun._creationTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : null;

  const filteredEmployees = useMemo(() => {
    const list = employees ?? [];
    if (!search.trim()) return [];
    const q = search.toLowerCase();
    return list
      .filter((e) => {
        if (employeeType === "current" && e.status !== "active") return false;
        if (employeeType === "separated" && e.status === "active") return false;
        const name = `${e.firstName} ${e.lastName}`.toLowerCase();
        const code = (e.employeeIdNumber ?? "").toLowerCase();
        return name.includes(q) || code.includes(q);
      })
      .slice(0, 10);
  }, [employees, employeeType, search]);

  const selectedEmp = (employees ?? []).find((e) => e._id === selectedEmpId) ?? null;

  const salaryHistory = useQuery(
    api.salaries.listByEmployee,
    workspaceId && selectedEmpId
      ? { workspaceId, employeeId: selectedEmpId }
      : "skip",
  );

  const latestSalary = useMemo(() => {
    if (!salaryHistory?.length) return null;
    return [...salaryHistory].sort((a, b) => b.effectiveDate - a.effectiveDate)[0]!;
  }, [salaryHistory]);

  const breakdown = useMemo(() => {
    if (!latestSalary) return null;
    const basic = latestSalary.basicSalary ?? 0;
    const findAllow = (name: string) =>
      latestSalary.allowances.find((a) => a.name.toLowerCase().includes(name.toLowerCase()))?.amount ?? 0;
    const hra = findAllow("hra");
    const conveyance = findAllow("conveyance");
    const specialAllowance = findAllow("special");
    return calculateStatutoryBreakdown({
      basic,
      hra,
      conveyance,
      specialAllowance,
      isPfApplicable: selectedEmp?.isPfMember ?? true,
      isEsiApplicable: selectedEmp?.isEsiMember ?? false,
    });
  }, [latestSalary, selectedEmp]);

  const componentGroups = useMemo(() => {
    const b = breakdown;
    const gross = b?.monthlyGross ?? 0;
    const empPf = b?.employeePf ?? 0;
    const empEsi = b?.employeeEsi ?? 0;
    const pt = gross > 15000 ? 200 : 0;
    const totalDeductions = empPf + empEsi + pt;
    const netPay = Math.max(0, gross - totalDeductions);

    const groups = [
      {
        name: "NET PAY",
        total: netPay,
        items: [{ label: "Net Pay", amount: netPay }],
      },
      {
        name: "GROSS",
        total: gross,
        items: [
          { label: "BASIC", amount: b?.basic ?? 0 },
          { label: "HRA", amount: b?.hra ?? 0 },
          { label: "CONVEYANCE", amount: b?.conveyance ?? 0 },
          { label: "SPECIAL ALLOWANCE", amount: b?.specialAllowance ?? 0 },
        ],
      },
      {
        name: "TOTAL DEDUCTIONS",
        total: -totalDeductions,
        items: [
          { label: "PF", amount: -empPf },
          { label: "PROF TAX", amount: -pt },
          { label: "ESI", amount: -empEsi },
        ],
      },
      {
        name: "SALARY MASTER",
        total: latestSalary?.grossSalary ?? 0,
        items: [
          { label: "FULL BASIC", amount: b?.basic ?? 0 },
          { label: "FULL HRA", amount: b?.hra ?? 0 },
          { label: "FULL CONVEYANCE", amount: b?.conveyance ?? 0 },
          { label: "FULL SPECIAL ALLOWANCE", amount: b?.specialAllowance ?? 0 },
        ],
      },
      { name: "CALCULATION FIELDS", total: 0, items: [] },
      {
        name: "CTC ITEMS",
        total: b?.monthlyCtc ?? 0,
        items: [{ label: "EMPLOYER PF CON", amount: b?.employerPfTotal ?? 0 }],
      },
      {
        name: "PF RELATED ITEMS",
        total: b?.pfWage ?? 0,
        items: [
          { label: "PF WAGE", amount: b?.pfWage ?? 0 },
          { label: "EMPLOYEE PF", amount: empPf },
          { label: "EMPLOYER PF", amount: b?.employerEpf ?? 0 },
          { label: "EPS", amount: b?.eps ?? 0 },
        ],
      },
      {
        name: "ESI RELATED ITEMS",
        total: b?.esiWage ?? 0,
        items: [
          { label: "ESI WAGE", amount: b?.esiWage ?? 0 },
          { label: "EMPLOYEE ESI", amount: empEsi },
          { label: "EMPLOYER ESI", amount: b?.employerEsi ?? 0 },
        ],
      },
      { name: "PROF TAX RELATED ITEMS", total: pt, items: [{ label: "PROF TAX", amount: pt }] },
      { name: "INCOME TAX RELATED ITEMS", total: 0, items: [] },
      { name: "PERQUISITE ITEMS", total: 0, items: [] },
      { name: "EXEMPTION ITEMS", total: 0, items: [] },
    ];

    if (!componentSearch.trim()) return groups;
    const q = componentSearch.toLowerCase();
    return groups.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.items.some((i) => i.label.toLowerCase().includes(q)),
    );
  }, [breakdown, latestSalary, componentSearch]);

  const toggleGroup = (name: string) => {
    setExpandedGroups((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    componentGroups.forEach((g) => {
      next[g.name] = true;
    });
    setExpandedGroups(next);
  };

  const handleProcessPayroll = async () => {
    if (!workspaceId || !selectedEmp || !latestSalary) {
      toast.error("Select an employee with a saved salary structure first.");
      return;
    }
    setProcessingPayroll(true);
    try {
      await createPayrollRun({ workspaceId, periodMonth: currentPeriodMonth });
      toast.success(`Payroll processed for ${selectedEmp.firstName} ${selectedEmp.lastName}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to process payroll.";
      toast.error(msg);
    } finally {
      setProcessingPayroll(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <PayrollHeader currentTab="inputs" currentSubTitle="Salary" />

      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-16">
        {showHelp ? (
          <div className="rounded-md border border-[#cfe2f3] bg-[#f4f9fd] px-4 py-3 text-xs text-slate-700">
            <div className="flex items-start justify-between gap-4">
              <p className="leading-relaxed">
                The <span className="font-semibold">Salary</span> page provides information on an employee&apos;s salary such as Net pay, Gross, Total deduction, and Loss of pay for the selected payroll month. The page enables you to add/revise an employee&apos;s salary, edit the values of salary components, and process the revised salary.
              </p>
              <button
                type="button"
                onClick={() => setShowHelp(false)}
                className="shrink-0 text-blue-600 hover:underline"
              >
                Hide Help
              </button>
            </div>
            <p className="mt-2 text-slate-600">
              Explore the Salary page with{" "}
              <Link href="/admin/payroll/information" className="text-blue-600 hover:underline">Help-Doc</Link>,{" "}
              <Link href="/admin/payroll/information" className="text-blue-600 hover:underline">How-to Videos</Link> and{" "}
              <Link href="/admin/payroll/information" className="text-blue-600 hover:underline">FAQs</Link>.
            </p>
          </div>
        ) : (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowHelp(true)}
              className="text-xs text-blue-600 hover:underline"
            >
              Show Help
            </button>
          </div>
        )}

        {/* Employee Selector + Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div className="flex items-center gap-2">
              <label htmlFor="salary-emp-type" className="text-slate-500 font-medium">
                Employee Type:
              </label>
              <select
                id="salary-emp-type"
                value={employeeType}
                onChange={(e) => {
                  setEmployeeType(e.target.value as "current" | "all" | "separated");
                  setSelectedEmpId(null);
                  setSearch("");
                }}
                className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-slate-800"
              >
                <option value="current">Current Employees</option>
                <option value="all">All Employees</option>
                <option value="separated">Former Employees</option>
              </select>
            </div>

            {selectedEmp ? (
              <div className="flex items-center gap-3 rounded-full border border-slate-300 bg-white px-3 py-1">
                <div>
                  <div className="font-semibold text-slate-900">
                    {selectedEmp.firstName} {selectedEmp.lastName}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    #{selectedEmp.employeeIdNumber || "—"}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Clear selected employee"
                  onClick={() => {
                    setSelectedEmpId(null);
                    setSearch("");
                  }}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="relative min-w-[240px]">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  aria-label="Search Employee"
                  placeholder="Search by Emp No / Name"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                />
                {search.trim() && (
                  <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-60 overflow-auto rounded border border-slate-200 bg-white shadow-lg">
                    {filteredEmployees.length === 0 ? (
                      <div className="px-3 py-2 text-xs text-slate-500">No matching employee found.</div>
                    ) : (
                      filteredEmployees.map((emp) => (
                        <button
                          key={emp._id}
                          type="button"
                          onClick={() => {
                            setSelectedEmpId(emp._id);
                            setSearch("");
                          }}
                          className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-slate-50"
                        >
                          <span className="font-medium text-slate-800">
                            {emp.firstName} {emp.lastName}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500">
                            #{emp.employeeIdNumber || "—"}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}

            {lastProcessedAt && (
              <div className="rounded bg-slate-100 px-3 py-1 text-[11px] text-slate-600">
                Payroll Processed On: <span className="font-semibold">Today at {lastProcessedAt}</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              disabled={!selectedEmp}
              onClick={() => setShowPreviewModal(true)}
              className="rounded bg-[#2d5be3] px-3.5 py-1.5 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              Preview Payslip
            </button>
            <button
              type="button"
              disabled={!selectedEmp}
              onClick={() =>
                selectedEmp &&
                router.push(`/admin/payroll/inputs/salary-revision?employeeId=${selectedEmp._id}`)
              }
              className="rounded border border-slate-300 bg-white px-3.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Update Salary
            </button>
            <button
              type="button"
              disabled={!selectedEmp || processingPayroll}
              onClick={() => void handleProcessPayroll()}
              className="rounded bg-[#2d5be3] px-3.5 py-1.5 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {processingPayroll ? "Processing..." : "Process Payroll"}
            </button>
          </div>
        </div>

        {/* Component Group Accordion + Right Employee Details */}
        {selectedEmp && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 rounded-lg border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs">
                <span className="font-semibold text-slate-600">Component Group</span>
              </div>
              <div className="flex items-center gap-4 border-b border-slate-100 px-4 py-2.5 text-xs">
                <input
                  type="text"
                  placeholder="Search by component"
                  value={componentSearch}
                  onChange={(e) => setComponentSearch(e.target.value)}
                  className="w-56 rounded border border-slate-300 px-2.5 py-1 text-xs focus:border-blue-500 focus:outline-hidden"
                />
                <button
                  type="button"
                  onClick={expandAll}
                  className="font-medium text-blue-600 hover:underline"
                >
                  Expand All
                </button>
              </div>

              <div className="divide-y divide-slate-100 text-xs">
                {componentGroups.map((group) => {
                  const isOpen = !!expandedGroups[group.name];
                  return (
                    <div key={group.name}>
                      <button
                        type="button"
                        onClick={() => toggleGroup(group.name)}
                        className="flex w-full items-center justify-between px-4 py-2.5 hover:bg-slate-50"
                      >
                        <span className="flex items-center gap-2 font-medium text-slate-800">
                          {isOpen ? (
                            <MinusSquare className="h-3.5 w-3.5 text-slate-500" />
                          ) : (
                            <PlusSquare className="h-3.5 w-3.5 text-slate-500" />
                          )}
                          {group.name}
                        </span>
                        <span className="font-mono font-medium text-slate-900">
                          {formatInr(group.total)}
                        </span>
                      </button>
                      {isOpen && group.items.length > 0 && (
                        <div className="divide-y divide-slate-100 bg-slate-50/60 pl-10 pr-4">
                          {group.items.map((item) => (
                            <div
                              key={item.label}
                              className="flex items-center justify-between py-2 text-[11px] text-slate-600"
                            >
                              <span>{item.label}</span>
                              <span className="font-mono">{formatInr(item.amount)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Details */}
            <div className="rounded-lg border border-slate-200 bg-white p-5 h-fit text-xs">
              <h3 className="text-sm font-semibold text-slate-800 border-b border-slate-100 pb-2">
                Details
              </h3>
              <div className="mt-4 space-y-3">
                <div>
                  <div className="text-[11px] text-slate-400">Join Date</div>
                  <div className="font-medium text-slate-800">
                    {formatDateDisplay(selectedEmp.joiningDate)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Date Of Birth</div>
                  <div className="font-medium text-slate-800">
                    {formatDateDisplay(selectedEmp.dateOfBirth)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Location</div>
                  <div className="font-medium text-slate-800">
                    {selectedEmp.location || "—"}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Department</div>
                  <div className="font-medium text-slate-800">
                    {selectedEmp.department || "—"}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Designation</div>
                  <div className="font-medium text-slate-800">
                    {selectedEmp.designation || "—"}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Preview Payslip Modal */}
      {showPreviewModal && selectedEmp && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-lg bg-white p-6 shadow-xl text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                Payslip Preview — {selectedEmp.firstName} {selectedEmp.lastName}
              </h3>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <h4 className="font-semibold text-slate-800 mb-2">Earnings</h4>
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span>Basic</span>
                    <span>₹{formatInr(breakdown?.basic ?? 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>HRA</span>
                    <span>₹{formatInr(breakdown?.hra ?? 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Conveyance</span>
                    <span>₹{formatInr(breakdown?.conveyance ?? 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Special Allowance</span>
                    <span>₹{formatInr(breakdown?.specialAllowance ?? 0)}</span>
                  </div>
                </div>
              </div>
              <div>
                <h4 className="font-semibold text-slate-800 mb-2">Deductions</h4>
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span>Employee PF</span>
                    <span>₹{formatInr(breakdown?.employeePf ?? 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Employee ESI</span>
                    <span>₹{formatInr(breakdown?.employeeEsi ?? 0)}</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3 font-semibold text-slate-900">
              <span>Net Pay</span>
              <span>
                ₹{formatInr(Math.max(0, (breakdown?.monthlyGross ?? 0) - (breakdown?.employeePf ?? 0) - (breakdown?.employeeEsi ?? 0)))}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
