"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  DollarSign,
  Download,
  FileCheck,
  FileSpreadsheet,
  FileText,
  Filter,
  Info,
  Layers,
  Loader2,
  Lock,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  Unlock,
  Upload,
  User,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { PayrollHeader } from "../payroll-header";

export default function PayrollInputsPage() {
  const { current, workspaces } = useWorkspace();
  const effectiveWorkspaceId = current ?? workspaces[0]?._id;

  // Selected period month (default to Nov 2026)
  const [periodMonth, setPeriodMonth] = useState("2026-11");
  const [searchTerm, setSearchTerm] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [inputTypeFilter, setInputTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Add Input Modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [newInputType, setNewInputType] = useState<
    | "bonus"
    | "variable_pay"
    | "incentive"
    | "reimbursement"
    | "arrears"
    | "custom_deduction"
    | "advance_salary"
    | "overtime"
    | "one_time_allowance"
  >("bonus");
  const [amount, setAmount] = useState("");
  const [effectiveDate, setEffectiveDate] = useState("2026-11-26");
  const [description, setDescription] = useState("");
  const [supportingRef, setSupportingRef] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Queries
  const liveEmployees = useQuery(
    api.employees.list,
    effectiveWorkspaceId ? { workspaceId: effectiveWorkspaceId } : "skip",
  );

  const liveInputs = useQuery(
    api.payrollGovernance.listPayrollInputs,
    effectiveWorkspaceId
      ? {
          workspaceId: effectiveWorkspaceId,
          periodMonth,
          department: departmentFilter,
          inputType: inputTypeFilter,
          status: statusFilter,
        }
      : "skip",
  );

  const governanceState = useQuery(
    api.payrollGovernance.getPayrollGovernanceState,
    effectiveWorkspaceId
      ? { workspaceId: effectiveWorkspaceId, periodMonth }
      : "skip",
  );

  // Mutations
  const addInputMutation = useMutation(api.payrollGovernance.addPayrollInput);
  const deleteInputMutation = useMutation(
    api.payrollGovernance.deletePayrollInput,
  );

  // Department options
  const departments = useMemo(() => {
    const set = new Set<string>();
    (liveEmployees ?? []).forEach((e) => {
      if (e.department) set.add(e.department);
    });
    return Array.from(set).sort();
  }, [liveEmployees]);

  // Filtered rows by search term
  const filteredInputs = useMemo(() => {
    if (!liveInputs) return [];
    return liveInputs.filter((item) => {
      if (!searchTerm) return true;
      const term = searchTerm.toLowerCase();
      return (
        item.employeeName.toLowerCase().includes(term) ||
        item.employeeCode.toLowerCase().includes(term) ||
        item.description.toLowerCase().includes(term)
      );
    });
  }, [liveInputs, searchTerm]);

  // Totals
  const totals = useMemo(() => {
    const bonus = 0;
    let variable = 0;
    let deduction = 0;
    (filteredInputs ?? []).forEach((item) => {
      if (
        item.inputType === "custom_deduction" ||
        item.inputType === "advance_salary"
      ) {
        deduction += item.amount;
      } else {
        variable += item.amount;
      }
    });
    return { count: filteredInputs.length, variable, deduction };
  }, [filteredInputs]);

  const handleCreateInput = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !effectiveWorkspaceId ||
      !selectedEmployeeId ||
      !amount ||
      !description.trim()
    ) {
      alert("Please fill all required fields.");
      return;
    }

    setIsSubmitting(true);
    setActionSuccess(null);

    try {
      await addInputMutation({
        workspaceId: effectiveWorkspaceId as Id<"workspaces">,
        employeeId: selectedEmployeeId as Id<"employees">,
        periodMonth,
        inputType: newInputType,
        amount: Number.parseFloat(amount),
        effectiveDate,
        description: description.trim(),
        supportingReference: supportingRef.trim() || undefined,
      });

      setActionSuccess("Payroll input saved and approved successfully.");
      setTimeout(() => {
        setIsAddModalOpen(false);
        setActionSuccess(null);
        setAmount("");
        setDescription("");
        setSupportingRef("");
      }, 1200);
    } catch (err: unknown) {
      alert(`Error adding input: ${(err as Error).message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteInput = async (
    inputId: string,
    inputType: string,
    amt: number,
  ) => {
    if (!effectiveWorkspaceId) return;
    const reason = prompt(
      `Reason for deleting this ₹${amt} ${inputType} input:`,
    );
    if (!reason || !reason.trim()) return;

    try {
      await deleteInputMutation({
        workspaceId: effectiveWorkspaceId as Id<"workspaces">,
        inputId: inputId as Id<"payrollInputs">,
        reason: reason.trim(),
      });
    } catch (err: unknown) {
      alert(`Deletion failed: ${(err as Error).message}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans">
      <PayrollHeader
        currentTab="inputs"
        currentSubTitle="Salary & Variable Inputs"
      />

      <main className="flex-1 p-3 sm:p-6 max-w-7xl w-full mx-auto space-y-5">
        {/* Module Title & Month Selection Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-xs">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-sky-50 text-sky-700 rounded-md">
                <DollarSign className="w-5 h-5" />
              </span>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                Payroll Inputs Management
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Add, audit, and reconcile monthly variable pay, incentives,
              bonuses, arrears, and ad-hoc deductions.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs">
              <span className="text-slate-500 font-medium">
                Payroll Period:
              </span>
              <select
                value={periodMonth}
                onChange={(e) => setPeriodMonth(e.target.value)}
                aria-label="Payroll Period Selector"
                className="bg-transparent font-bold text-slate-800 outline-none cursor-pointer"
              >
                <option value="2026-11">November 2026</option>
                <option value="2026-10">October 2026</option>
                <option value="2026-09">September 2026</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                if (governanceState?.payrollInputsLocked) {
                  alert(
                    `Payroll inputs are locked for period ${periodMonth}. Unlock governance first.`,
                  );
                  return;
                }
                setIsAddModalOpen(true);
                const firstEmp = liveEmployees?.[0];
                if (firstEmp && !selectedEmployeeId) {
                  setSelectedEmployeeId(firstEmp._id);
                }
              }}
              disabled={governanceState?.payrollInputsLocked}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 shadow-xs ${
                governanceState?.payrollInputsLocked
                  ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                  : "bg-sky-600 text-white hover:bg-sky-700"
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Payroll Input</span>
            </button>
          </div>
        </div>

        {/* Governance Lock Alert Banner */}
        {governanceState?.payrollInputsLocked ? (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-center justify-between text-xs text-amber-800">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                <strong>Inputs Locked:</strong> Payroll inputs for{" "}
                <strong>{periodMonth}</strong> are currently locked under
                payroll governance. Modifying or adding records is restricted.
              </span>
            </div>
            <Link
              href="/admin/payroll/governance"
              className="font-semibold underline hover:text-amber-900"
            >
              Open Governance Console
            </Link>
          </div>
        ) : (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-center justify-between text-xs text-emerald-800">
            <div className="flex items-center gap-2">
              <Unlock className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                <strong>Inputs Open:</strong> Period{" "}
                <strong>{periodMonth}</strong> is unlocked. You can enter bonus,
                incentives, and adjustments before cutoff.
              </span>
            </div>
            <Link
              href="/admin/payroll/inputs/validation"
              className="font-semibold underline hover:text-emerald-900"
            >
              Verify Input Readiness &rarr;
            </Link>
          </div>
        )}

        {/* 3 Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-xs font-semibold text-slate-500">
              Total Inputs Entered
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              {totals.count}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              For period {periodMonth}
            </div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-xs font-semibold text-emerald-600">
              Total Additional Earnings
            </div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">
              ₹{totals.variable.toLocaleString("en-IN")}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Bonuses, incentives & arrears
            </div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-xs font-semibold text-rose-600">
              Total Additional Deductions
            </div>
            <div className="text-2xl font-bold text-rose-700 mt-1">
              ₹{totals.deduction.toLocaleString("en-IN")}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Advances & one-time deductions
            </div>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            {/* Search */}
            <div className="relative w-full sm:w-56">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search employee or code..."
                className="w-full pl-9 pr-3 py-1.5 text-xs sm:text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            {/* Department */}
            <div className="w-full sm:w-44">
              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                aria-label="Department Filter"
                className="w-full px-3 py-1.5 text-xs sm:text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              >
                <option value="all">
                  All Departments ({departments.length})
                </option>
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            {/* Input Type */}
            <div className="w-full sm:w-44">
              <select
                value={inputTypeFilter}
                onChange={(e) => setInputTypeFilter(e.target.value)}
                aria-label="Input Type Filter"
                className="w-full px-3 py-1.5 text-xs sm:text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              >
                <option value="all">All Input Types</option>
                <option value="bonus">Bonus</option>
                <option value="variable_pay">Variable Pay</option>
                <option value="incentive">Incentive</option>
                <option value="reimbursement">Reimbursement</option>
                <option value="arrears">Arrears</option>
                <option value="custom_deduction">Custom Deduction</option>
                <option value="advance_salary">Advance Salary</option>
              </select>
            </div>
          </div>
        </div>

        {/* Inputs Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold text-xs">
                  <th className="py-3 px-4">Employee</th>
                  <th className="py-3 px-3">Input Type</th>
                  <th className="py-3 px-3">Payroll Month</th>
                  <th className="py-3 px-3 text-right">Amount</th>
                  <th className="py-3 px-3">Effective Date</th>
                  <th className="py-3 px-3">Description</th>
                  <th className="py-3 px-3">Approval Status</th>
                  <th className="py-3 px-3">Entered By</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {liveInputs === undefined ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="py-12 text-center text-slate-400"
                    >
                      <div className="flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
                        <span>Loading payroll inputs...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredInputs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="py-12 text-center text-slate-400"
                    >
                      <div className="flex flex-col items-center justify-center gap-1.5">
                        <FileCheck className="w-6 h-6 text-slate-400" />
                        <span className="font-semibold text-slate-700">
                          No payroll inputs found
                        </span>
                        <span className="text-xs text-slate-400">
                          Click "Add Payroll Input" to record variable pay,
                          incentives, or deductions.
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredInputs.map((item) => (
                    <tr
                      key={item._id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        <div>{item.employeeName}</div>
                        <div className="text-[11px] text-slate-400 font-normal">
                          {item.employeeCode} • {item.department}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold capitalize bg-slate-100 text-slate-800">
                          {item.inputType.replace("_", " ")}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-700 font-medium whitespace-nowrap">
                        {item.periodMonth}
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-slate-900 whitespace-nowrap">
                        ₹{item.amount.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                        {item.effectiveDate}
                      </td>
                      <td
                        className="py-3 px-3 text-slate-600 text-xs max-w-xs truncate"
                        title={item.description}
                      >
                        {item.description}
                        {item.supportingReference && (
                          <span className="text-slate-400 ml-1">
                            ({item.supportingReference})
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {item.status?.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-500 text-xs">
                        {item.enteredByName}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {!governanceState?.payrollInputsLocked &&
                          item.status !== "applied" && (
                            <button
                              type="button"
                              onClick={() =>
                                handleDeleteInput(
                                  item._id,
                                  item.inputType,
                                  item.amount,
                                )
                              }
                              title="Delete payroll input"
                              className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Add Input Modal */}
        {isAddModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
            <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 bg-sky-50 text-sky-700 rounded-md">
                    <DollarSign className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Add Payroll Input
                    </h3>
                    <p className="text-xs text-slate-500">
                      Period: {periodMonth}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateInput} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Select Employee *
                  </label>
                  <select
                    value={selectedEmployeeId}
                    onChange={(e) => setSelectedEmployeeId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                    required
                  >
                    {(liveEmployees ?? []).map((e) => (
                      <option key={e._id} value={e._id}>
                        {e.firstName} {e.lastName} (
                        {e.employeeIdNumber ?? "EMP"}) •{" "}
                        {e.department ?? "General"}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Input Type *
                    </label>
                    <select
                      value={newInputType}
                      onChange={(e) =>
                        setNewInputType(
                          e.target.value as
                            | "bonus"
                            | "variable_pay"
                            | "incentive"
                            | "arrears"
                            | "reimbursement"
                            | "custom_deduction"
                            | "advance_salary"
                            | "overtime",
                        )
                      }
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                    >
                      <option value="bonus">Bonus</option>
                      <option value="variable_pay">Variable Pay</option>
                      <option value="incentive">Incentive</option>
                      <option value="arrears">Arrears</option>
                      <option value="reimbursement">Reimbursement</option>
                      <option value="custom_deduction">Custom Deduction</option>
                      <option value="advance_salary">Advance Salary</option>
                      <option value="overtime">Overtime</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Amount (₹) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="1"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="e.g. 5000"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Effective Date *
                  </label>
                  <input
                    type="date"
                    value={effectiveDate}
                    onChange={(e) => setEffectiveDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Description / Purpose *
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g. Q3 Performance Achievement Incentive"
                    rows={2}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Supporting Reference (Optional)
                  </label>
                  <input
                    type="text"
                    value={supportingRef}
                    onChange={(e) => setSupportingRef(e.target.value)}
                    placeholder="e.g. DOC-APP-0941"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                  />
                </div>

                {actionSuccess && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs flex items-center gap-2">
                    <Check className="w-4 h-4 shrink-0" />
                    <span>{actionSuccess}</span>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    disabled={isSubmitting}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <span>Save & Approve</span>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
