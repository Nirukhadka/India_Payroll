"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { calculateStatutoryBreakdown } from "@v1/backend/convex/statutoryEngine";
import { useMutation, useQuery } from "convex/react";
import { RefreshCw, Settings } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PayrollHeader } from "../../payroll-header";

export default function SalaryRevisionPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const employeeIdParam = searchParams.get("employeeId") ?? "";
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;

  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );
  const addSalary = useMutation(api.salaries.add);

  const [selectedEmpId, setSelectedEmpId] = useState(employeeIdParam);

  useEffect(() => {
    if (employeeIdParam && employees?.some((e) => e._id === employeeIdParam)) {
      setSelectedEmpId((prev) => prev || employeeIdParam);
    }
  }, [employeeIdParam, employees]);
  const [monthlyCtc, setMonthlyCtc] = useState(0);
  const [employerPf, setEmployerPf] = useState(0);
  const [basic, setBasic] = useState(0);
  const [hra, setHra] = useState(0);
  const [conveyance, setConveyance] = useState(0);
  const [specialAllowance, setSpecialAllowance] = useState(0);
  const [effectiveFrom, setEffectiveFrom] = useState("2026-12-08");
  const [payoutMonth, setPayoutMonth] = useState("Dec 2026");
  const [employeeRemarks, setEmployeeRemarks] = useState("");
  const [notes, setNotes] = useState("");
  const [processing, setProcessing] = useState(false);

  const selectedEmp =
    (employees ?? []).find((e) => e._id === selectedEmpId) ?? employees?.[0];

  const breakdown = calculateStatutoryBreakdown({
    basic,
    hra,
    conveyance,
    specialAllowance,
    isPfApplicable: selectedEmp?.isPfMember ?? true,
    isEsiApplicable: selectedEmp?.isEsiMember ?? false,
  });

  const handleMonthlyCtcChange = (val: number) => {
    setMonthlyCtc(val);
    const calcBasic = val <= 0 ? 0 : Math.min(val, Math.max(17500, Math.round(val * 0.5)));
    const calcHra = val <= 0 ? 0 : Math.min(Math.max(0, val - calcBasic), Math.max(7500, Math.round(val * 0.2)));
    const calcPf = Math.min(3000, Math.round(calcBasic * 0.12));
    const calcConv = val <= 25000 ? 0 : 2000;
    const calcSpecial = Math.max(0, val - calcBasic - calcHra - calcConv);
    setEmployerPf(calcPf);
    setBasic(calcBasic);
    setHra(calcHra);
    setConveyance(calcConv);
    setSpecialAllowance(calcSpecial);
  };

  const handleSave = async () => {
    if (!workspaceId || !selectedEmp) {
      toast.error("Please select an employee.");
      return;
    }
    if (monthlyCtc <= 0) {
      toast.error("Monthly CTC must be greater than 0.");
      return;
    }
    if (!effectiveFrom) {
      toast.error("Effective From date is required.");
      return;
    }
    setProcessing(true);
    try {
      await addSalary({
        workspaceId,
        employeeId: selectedEmp._id as Id<"employees">,
        basicSalary: basic,
        grossSalary: basic + hra + conveyance + specialAllowance,
        allowances: [
          { name: "HRA", amount: hra },
          { name: "Conveyance", amount: conveyance },
          { name: "Special Allowance", amount: specialAllowance },
        ],
        deductions: [{ name: "Employer PF", amount: employerPf }],
        effectiveDate: new Date(effectiveFrom).getTime(),
      });
      toast.success("Salary revision saved and payroll updated.");
      router.push("/en/admin/payroll/inputs/salary");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save salary revision.",
      );
    } finally {
      setProcessing(false);
    }
  };

  const annualCtc = monthlyCtc * 12;

  return (
    <div className="min-h-screen bg-[#f5f7f9]">
      <PayrollHeader />
      <div className="mx-auto max-w-6xl px-6 py-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4 rounded border border-slate-200 bg-white px-5 py-4">
          <div className="flex items-center gap-4">
            <select
              value={selectedEmp?._id ?? ""}
              onChange={(e) => setSelectedEmpId(e.target.value)}
              className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm"
            >
              {(employees ?? []).map((emp) => (
                <option key={emp._id} value={emp._id}>
                  {emp.firstName} {emp.lastName}
                </option>
              ))}
            </select>
            {selectedEmp && (
              <div className="text-xs text-slate-600">
                <span className="font-semibold text-slate-900">
                  {selectedEmp.firstName} {selectedEmp.lastName}
                </span>{" "}
                · {selectedEmp.designation ?? "Associate"}
              </div>
            )}
          </div>
          <Link
            href="/en/admin/payroll/inputs/salary"
            className="rounded border border-slate-300 bg-white px-4 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Back
          </Link>
        </div>

        <div className="rounded border border-slate-200 bg-white p-5">
          <div className="mb-3 flex justify-end">
            <button
              type="button"
              onClick={() => handleMonthlyCtcChange(monthlyCtc)}
              title="Recalculate components"
              className="rounded p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-y border-slate-200 bg-slate-50 text-left text-xs font-semibold text-slate-600">
                  <th className="px-4 py-3">Salary Item</th>
                  <th className="px-4 py-3 text-right">Current Salary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="px-4 py-3 text-slate-700">FULL BASIC</td>
                  <td className="px-4 py-3 text-right font-medium">
                    ₹{basic.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-slate-700">FULL HRA</td>
                  <td className="px-4 py-3 text-right font-medium">
                    ₹{hra.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-slate-700">FULL CONVEYANCE</td>
                  <td className="px-4 py-3 text-right font-medium">
                    ₹{conveyance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-slate-700">FULL SPECIAL ALLOWANCE</td>
                  <td className="px-4 py-3 text-right font-medium">
                    ₹{specialAllowance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </td>
                </tr>
                <tr className="bg-blue-50/40">
                  <td className="px-4 py-3 font-medium text-slate-800">ANNUAL CTC</td>
                  <td className="px-4 py-3 text-right font-semibold">
                    ₹{annualCtc.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </td>
                </tr>
                <tr className="bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-800">MONTHLY CTC</td>
                  <td className="px-4 py-3 text-right">
                    <input
                      type="number"
                      min={0}
                      value={monthlyCtc || ""}
                      onChange={(e) => handleMonthlyCtcChange(Number(e.target.value) || 0)}
                      placeholder="0.00"
                      className="w-44 rounded border border-slate-300 bg-white px-3 py-1.5 text-right text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <label className="w-36 text-xs font-medium text-slate-600">
                  Effective From
                </label>
                <input
                  type="date"
                  value={effectiveFrom}
                  onChange={(e) => setEffectiveFrom(e.target.value)}
                  className="rounded border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
              <div className="flex items-start gap-4">
                <label className="w-36 pt-1 text-xs font-medium text-slate-600">
                  Employee Remarks
                </label>
                <textarea
                  rows={3}
                  value={employeeRemarks}
                  onChange={(e) => setEmployeeRemarks(e.target.value)}
                  placeholder="This will be visible to employee."
                  className="flex-1 rounded border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <label className="w-36 text-xs font-medium text-slate-600">
                  Payout Month
                </label>
                <select
                  value={payoutMonth}
                  onChange={(e) => setPayoutMonth(e.target.value)}
                  className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm"
                >
                  <option value="Nov 2026">Nov 2026</option>
                  <option value="Dec 2026">Dec 2026</option>
                  <option value="Jan 2027">Jan 2027</option>
                </select>
              </div>
              <div className="flex items-start gap-4">
                <label className="w-36 pt-1 text-xs font-medium text-slate-600">
                  Notes
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="This will not be visible to employee."
                  className="flex-1 rounded border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="mt-6 rounded border border-slate-200 bg-slate-50 p-4 text-xs">
            <h4 className="mb-3 font-semibold text-slate-800">
              Live Statutory Calculation Breakdown
            </h4>
            <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 sm:grid-cols-5">
              <div>
                <span className="text-slate-500">PF Wage:</span>{" "}
                <span className="font-mono font-medium">₹{breakdown.pfWage.toLocaleString("en-IN")}</span>
              </div>
              <div>
                <span className="text-slate-500">Employee PF:</span>{" "}
                <span className="font-mono font-medium">₹{breakdown.employeePf.toLocaleString("en-IN")}</span>
              </div>
              <div>
                <span className="text-slate-500">Employer PF:</span>{" "}
                <span className="font-mono font-medium">₹{breakdown.employerPfTotal.toLocaleString("en-IN")}</span>
              </div>
              <div>
                <span className="text-slate-500">EPS:</span>{" "}
                <span className="font-mono font-medium">₹{breakdown.eps.toLocaleString("en-IN")}</span>
              </div>
              <div>
                <span className="text-slate-500">Employer EPF (excl. EPS):</span>{" "}
                <span className="font-mono font-medium">₹{breakdown.employerEpf.toLocaleString("en-IN")}</span>
              </div>
              <div>
                <span className="text-slate-500">ESI Wage:</span>{" "}
                <span className="font-mono font-medium">₹{breakdown.esiWage.toLocaleString("en-IN")}</span>
              </div>
              <div>
                <span className="text-slate-500">Employee ESI:</span>{" "}
                <span className="font-mono font-medium">₹{breakdown.employeeEsi.toLocaleString("en-IN")}</span>
              </div>
              <div>
                <span className="text-slate-500">Employer ESI:</span>{" "}
                <span className="font-mono font-medium">₹{breakdown.employerEsi.toLocaleString("en-IN")}</span>
              </div>
              <div>
                <span className="text-slate-500">Monthly CTC:</span>{" "}
                <span className="font-mono font-semibold text-slate-900">₹{breakdown.monthlyCtc.toLocaleString("en-IN")}</span>
              </div>
              <div>
                <span className="text-slate-500">Annual CTC:</span>{" "}
                <span className="font-mono font-semibold text-slate-900">₹{breakdown.annualCtc.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>

          <div className="mt-6 flex justify-center">
            <button
              type="button"
              disabled={processing}
              onClick={handleSave}
              className="rounded bg-[#2d5be3] px-6 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {processing ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      </div>

      {processing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
          <div className="w-full max-w-md rounded-md bg-[#eef6fc] p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-800">
                Processing Payroll
              </h3>
              <Settings className="h-8 w-8 animate-spin text-slate-400" />
            </div>
            <div className="h-4 w-full overflow-hidden rounded bg-white">
              <div className="h-full w-2/3 animate-pulse bg-emerald-500" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
