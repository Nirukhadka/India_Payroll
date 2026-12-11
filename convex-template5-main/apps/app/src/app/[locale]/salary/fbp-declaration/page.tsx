"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export default function EmployeeFbpDeclarationPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;
  const [fy, setFy] = useState("2026 - 2027");
  const [amounts, setAmounts] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);

  const components = useQuery(
    api.fbp.listComponents,
    workspaceId ? { workspaceId } : "skip",
  );
  const myData = useQuery(
    api.fbp.getMyFbpDeclaration,
    workspaceId ? { workspaceId, financialYear: fy } : "skip",
  );

  const saveDraft = useMutation(api.fbp.saveDraftFbpDeclaration);
  const submitDecl = useMutation(api.fbp.submitFbpDeclaration);

  const activeComponents = (components ?? []).filter((c) => c.isActive);
  const declaration = myData?.declaration ?? null;
  const isLocked =
    declaration?.status === "submitted" || declaration?.status === "approved";

  useEffect(() => {
    if (!declaration) {
      setAmounts({});
      return;
    }
    const next: Record<string, number> = {};
    for (const item of declaration.items) {
      next[item.componentId] = item.declaredAmount;
    }
    setAmounts(next);
  }, [declaration?._id, declaration?.updatedAt]);

  const totalDeclared = activeComponents.reduce(
    (sum, c) => sum + (amounts[c._id] ?? 0),
    0,
  );

  const handleSaveDraft = async () => {
    if (!workspaceId || !myData?.employeeId) {
      toast.error("No linked employee profile found in this workspace.");
      return;
    }
    setBusy(true);
    try {
      await saveDraft({
        workspaceId,
        employeeId: myData.employeeId,
        financialYear: fy,
        items: activeComponents.map((c) => ({
          componentId: c._id as Id<"fbpComponents">,
          declaredAmount: amounts[c._id] ?? 0,
        })),
      });
      toast.success("FBP draft saved.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save draft.");
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async () => {
    if (!workspaceId || !declaration?._id) {
      toast.error("Save a draft before submitting.");
      return;
    }
    setBusy(true);
    try {
      await submitDecl({
        workspaceId,
        declarationId: declaration._id,
      });
      toast.success("FBP declaration submitted for review.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">
            FBP Declaration
          </h1>
          <p className="text-xs text-slate-500">
            Configure your Flexible Benefit Plan allocations for the selected financial year.
          </p>
        </div>
        <select
          aria-label="Financial Year"
          value={fy}
          onChange={(e) => setFy(e.target.value)}
          className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800"
        >
          <option value="2026 - 2027">2026 - 2027</option>
          <option value="2025 - 2026">2025 - 2026</option>
        </select>
      </div>

      {declaration && (
        <div className="rounded-lg border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <span className="font-semibold text-slate-800">Status: </span>
            <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold uppercase text-slate-700">
              {declaration.status}
            </span>
            {declaration.remarks && (
              <span className="ml-3 text-slate-500">
                Remarks: {declaration.remarks}
              </span>
            )}
          </div>
          <div className="text-slate-700 font-medium">
            Declared: ₹{declaration.totalDeclared.toLocaleString("en-IN")} · Approved: ₹
            {(declaration.totalApproved ?? 0).toLocaleString("en-IN")}
          </div>
        </div>
      )}

      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="px-4 py-2.5 font-medium">Component</th>
              <th className="px-4 py-2.5 font-medium">Monthly Limit</th>
              <th className="px-4 py-2.5 font-medium">Annual Limit</th>
              <th className="px-4 py-2.5 font-medium">Declared Amount (₹)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {activeComponents.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                  No active FBP components configured for this workspace.
                </td>
              </tr>
            ) : (
              activeComponents.map((comp) => (
                <tr key={comp._id}>
                  <td className="px-4 py-3 font-medium text-slate-800">
                    {comp.name}{" "}
                    <span className="text-[11px] text-slate-400">({comp.code})</span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    ₹{comp.maxMonthlyLimit.toLocaleString("en-IN")}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    ₹{comp.maxAnnualLimit.toLocaleString("en-IN")}
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      min={0}
                      max={comp.maxAnnualLimit}
                      disabled={isLocked || busy}
                      value={amounts[comp._id] ?? 0}
                      onChange={(e) =>
                        setAmounts((prev) => ({
                          ...prev,
                          [comp._id]: Number(e.target.value) || 0,
                        }))
                      }
                      className="w-36 rounded border border-slate-300 px-2.5 py-1 text-xs text-slate-800 disabled:bg-slate-100"
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm font-semibold text-slate-800">
          Total Declared: ₹{totalDeclared.toLocaleString("en-IN")}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isLocked || busy || activeComponents.length === 0}
            onClick={() => void handleSaveDraft()}
            className="rounded border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Save Draft
          </button>
          <button
            type="button"
            disabled={
              isLocked ||
              busy ||
              !declaration ||
              (declaration.status !== "draft" && declaration.status !== "rejected")
            }
            onClick={() => void handleSubmit()}
            className="rounded bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            Submit Declaration
          </button>
        </div>
      </div>
    </div>
  );
}
