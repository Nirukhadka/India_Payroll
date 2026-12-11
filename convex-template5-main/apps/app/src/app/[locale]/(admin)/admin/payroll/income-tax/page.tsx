"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { calculateAnnualTds } from "@v1/backend/convex/statutoryTds";
import { useMutation, useQuery } from "convex/react";
import { Loader2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { PayrollHeader } from "../payroll-header";

const IT_TABS = [
  "Income",
  "Previous Employer",
  "Exemptions",
  "Perquisite",
  "Deductions",
  "Others",
  "House Property",
  "Regime",
  "Result",
] as const;

export default function IncomeTaxPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;
  const [selectedEmpId, setSelectedEmpId] = useState("");
  const [financialYear, setFinancialYear] = useState("2026-27");
  const [activeTab, setActiveTab] =
    useState<(typeof IT_TABS)[number]>("Income");
  const [reviewing, setReviewing] = useState(false);

  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );
  const declarations = useQuery(
    api.declarations.listDeclarations,
    workspaceId ? { workspaceId, financialYear } : "skip",
  );
  const reviewDeclaration = useMutation(api.declarations.reviewDeclaration);

  const effectiveEmpId = selectedEmpId || employees?.[0]?._id;
  const emp = (employees ?? []).find((e: any) => e._id === effectiveEmpId);
  const empDecl = useMemo(
    () => (declarations ?? []).find((d: any) => d.employeeId === effectiveEmpId),
    [declarations, effectiveEmpId],
  );

  const tdsResult = useMemo(() => {
    const annualGross = Number((emp as any)?.annualCtc ?? (emp as any)?.grossSalary ?? 0);
    const monthlyGross = annualGross > 0 ? annualGross / 12 : 0;
    const d = (empDecl ?? {}) as Record<string, any>;
    return calculateAnnualTds({
      currentMonthlyGross: monthlyGross,
      ytdTdsDeducted: 0,
      remainingPayrollMonths: 12,
      taxRegime: empDecl?.regime ?? "new",
      declarations: empDecl
        ? {
            section80C: Number(d.section80C ?? d.declarations?.section80C ?? 0),
            section80D: Number(d.section80D ?? d.declarations?.section80D ?? 0),
            section80CCD1B: Number(d.section80CCD1B ?? d.declarations?.section80CCD1B ?? 0),
            hraExemption: Number(d.hraRentPaid ?? d.declarations?.hraRentPaid ?? 0),
            homeLoanInterestSec24: Number(d.homeLoanInterest ?? d.declarations?.homeLoanInterest ?? 0),
            otherChapterVIA: Number(d.otherDeductions ?? d.declarations?.otherDeductions ?? 0),
          }
        : undefined,
    });
  }, [emp, empDecl]);

  const handleReview = async (status: "approved" | "rejected") => {
    if (!workspaceId || !empDecl) return;
    const remarks =
      status === "rejected"
        ? window.prompt("Enter rejection remarks:")?.trim()
        : undefined;
    if (status === "rejected" && !remarks) {
      toast.error("Rejection remarks are required.");
      return;
    }
    setReviewing(true);
    try {
      await reviewDeclaration({
        workspaceId,
        declarationId: empDecl._id as Id<"taxDeclarations">,
        status,
        reviewRemarks: remarks,
      });
      toast.success(`Declaration ${status}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to review declaration.");
    } finally {
      setReviewing(false);
    }
  };

  if (employees === undefined) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <PayrollHeader currentTab="inputs" currentSubTitle="Income Tax" />
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-12">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <label className="text-xs font-semibold text-slate-600">
              Employee:
            </label>
            <select
              value={effectiveEmpId ?? ""}
              onChange={(e) => setSelectedEmpId(e.target.value)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-white"
            >
              {(employees ?? []).map((e: any) => (
                <option key={e._id} value={e._id}>
                  {e.firstName} {e.lastName}
                </option>
              ))}
            </select>
            <label className="text-xs font-semibold text-slate-600">FY:</label>
            <select
              value={financialYear}
              onChange={(e) => setFinancialYear(e.target.value)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-white"
            >
              <option value="2026-27">FY 2026–2027</option>
              <option value="2025-26">FY 2025–2026</option>
            </select>
          </div>
          {emp && (
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
              <span>
                Regime:{" "}
                <strong className="text-slate-800">
                  {empDecl?.regime === "old" ? "Old Tax Regime" : "New Tax Regime"}
                </strong>
              </span>
              <span>
                · Declaration:{" "}
                <strong className="text-slate-800 uppercase">
                  {empDecl?.status ?? "none"}
                </strong>
              </span>
              <span>
                · Department:{" "}
                <strong className="text-slate-800">
                  {emp.department || "General"}
                </strong>
              </span>
              {empDecl?.status === "submitted" && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={reviewing}
                    onClick={() => void handleReview("approved")}
                    className="rounded bg-blue-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={reviewing}
                    onClick={() => void handleReview("rejected")}
                    className="rounded border border-rose-300 bg-white px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="border-b border-slate-200 flex flex-wrap gap-5 px-1">
          {IT_TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setActiveTab(t)}
              className={`pb-2.5 text-xs font-semibold border-b-2 transition ${
                activeTab === t
                  ? "border-[#3557CA] text-[#3557CA]"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-6 text-xs text-slate-600 space-y-3">
          <h3 className="text-sm font-semibold text-slate-800">
            {activeTab} — {emp ? `${emp.firstName} ${emp.lastName}` : ""} (FY {financialYear})
          </h3>
          {activeTab === "Result" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded border border-slate-200 p-3">
                <div className="text-slate-500">Taxable Income</div>
                <div className="text-sm font-semibold text-slate-900">₹{tdsResult.netTaxableIncome.toLocaleString("en-IN")}</div>
              </div>
              <div className="rounded border border-slate-200 p-3">
                <div className="text-slate-500">Standard Deduction</div>
                <div className="text-sm font-semibold text-slate-900">₹{tdsResult.standardDeduction.toLocaleString("en-IN")}</div>
              </div>
              <div className="rounded border border-slate-200 p-3">
                <div className="text-slate-500">Annual Tax (incl. Cess)</div>
                <div className="text-sm font-semibold text-slate-900">₹{tdsResult.totalAnnualTaxLiability.toLocaleString("en-IN")}</div>
              </div>
              <div className="rounded border border-slate-200 p-3">
                <div className="text-slate-500">Monthly TDS</div>
                <div className="text-sm font-semibold text-blue-700">₹{tdsResult.estimatedMonthlyTds.toLocaleString("en-IN")}</div>
              </div>
            </div>
          )}
          {activeTab === "Deductions" && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>80C: <strong>₹{Number((empDecl as any)?.section80C ?? 0).toLocaleString("en-IN")}</strong></div>
              <div>80D: <strong>₹{Number((empDecl as any)?.section80D ?? 0).toLocaleString("en-IN")}</strong></div>
              <div>80CCD(1B): <strong>₹{Number((empDecl as any)?.section80CCD1B ?? 0).toLocaleString("en-IN")}</strong></div>
              <div>Other: <strong>₹{Number((empDecl as any)?.otherDeductions ?? 0).toLocaleString("en-IN")}</strong></div>
            </div>
          )}
          {activeTab === "Exemptions" && (
            <div className="grid grid-cols-2 gap-3">
              <div>HRA Rent Paid: <strong>₹{Number((empDecl as any)?.hraRentPaid ?? 0).toLocaleString("en-IN")}</strong></div>
              <div>LTA: <strong>₹{Number((empDecl as any)?.ltaAmount ?? 0).toLocaleString("en-IN")}</strong></div>
            </div>
          )}
          {activeTab === "House Property" && (
            <div>Home Loan Interest (Sec 24b): <strong>₹{Number((empDecl as any)?.homeLoanInterest ?? 0).toLocaleString("en-IN")}</strong></div>
          )}
          {activeTab === "Regime" && (
            <div>Selected Regime: <strong>{empDecl?.regime === "old" ? "Old Tax Regime" : "New Tax Regime (Section 115BAC)"}</strong></div>
          )}
          {activeTab === "Income" && (
            <div>Annual Gross Income: <strong>₹{tdsResult.annualGrossSalary.toLocaleString("en-IN")}</strong></div>
          )}
          {(activeTab === "Previous Employer" || activeTab === "Perquisite" || activeTab === "Others") && (
            <p className="text-slate-500">
              {activeTab} details are pending GreytHR reference inspection and backend schema mapping.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
