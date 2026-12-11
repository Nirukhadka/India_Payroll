"use client";

import { api } from "@v1/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { EmployeeHeader } from "../employee-header";

const ORG_SECTIONS = [
  { key: "Division", label: "Division", description: "Company divisions for employee assignment." },
  { key: "Cost Center", label: "Cost Center", description: "Cost centers for payroll accounting." },
  { key: "Grade", label: "Grade", description: "Employee grades and levels." },
  { key: "Designation", label: "Designation", description: "Job titles and designations." },
  { key: "Location", label: "Location", description: "Office locations and branches." },
  { key: "Department", label: "Department", description: "Organizational departments." },
] as const;

export default function EmployeeSetupPage() {
  const searchParams = useSearchParams();
  const activeSection = searchParams.get("section");

  const lovItems = useQuery(api.systemSettings.getListOfValues, {});
  const saveListOfValue = useMutation(api.systemSettings.saveListOfValue);
  const deleteListOfValue = useMutation(api.systemSettings.deleteListOfValue);

  const [addingCategory, setAddingCategory] = useState<string | null>(null);
  const [newCode, setNewCode] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editDescription, setEditDescription] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const handleAdd = async (category: string) => {
    setErrorMsg("");
    if (!newCode.trim() || !newDescription.trim()) {
      setErrorMsg("Code and description are required.");
      return;
    }
    try {
      setSaving(true);
      await saveListOfValue({
        category,
        code: newCode.trim().toUpperCase(),
        description: newDescription.trim(),
        isActive: true,
      });
      setAddingCategory(null);
      setNewCode("");
      setNewDescription("");
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to save option.");
    } finally {
      setSaving(false);
    }
  };

  const handleEditSave = async (category: string, code: string) => {
    setErrorMsg("");
    if (!editDescription.trim()) {
      setErrorMsg("Description is required.");
      return;
    }
    try {
      setSaving(true);
      await saveListOfValue({
        category,
        code,
        description: editDescription.trim(),
        isActive: true,
      });
      setEditingKey(null);
      setEditDescription("");
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to update option.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: any) => {
    setErrorMsg("");
    try {
      await deleteListOfValue({ id });
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to delete option.");
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-slate-800">
      <EmployeeHeader />
      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="mb-6">
          <h1 className="text-xl font-bold text-slate-900">Employee Position Setup</h1>
          <p className="mt-1 text-sm text-slate-600">
            Configure organizational values used in employee onboarding and position management.
          </p>
          {errorMsg && (
            <div className="mt-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {errorMsg}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {ORG_SECTIONS.map((section) => {
            const isHighlighted = activeSection === section.key;
            const items = (lovItems || []).filter((item: any) => item.category === section.key);

            return (
              <section
                key={section.key}
                id={section.key.toLowerCase().replace(/\s+/g, "-")}
                data-section={section.key}
                className={`rounded-lg border bg-white p-5 shadow-xs ${
                  isHighlighted ? "border-blue-500 ring-2 ring-blue-100" : "border-slate-200"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">{section.label}</h2>
                    <p className="mt-1 text-xs text-slate-500">{section.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingCategory(addingCategory === section.key ? null : section.key);
                      setNewCode("");
                      setNewDescription("");
                      setErrorMsg("");
                    }}
                    className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </button>
                </div>

                {addingCategory === section.key && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 rounded border border-slate-200 bg-slate-50 p-2.5">
                    <input
                      type="text"
                      placeholder="Code (e.g. QA_OPT)"
                      value={newCode}
                      onChange={(e) => setNewCode(e.target.value)}
                      className="w-32 rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Description"
                      value={newDescription}
                      onChange={(e) => setNewDescription(e.target.value)}
                      className="flex-1 rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                    />
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleAdd(section.key)}
                      className="rounded bg-blue-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      Save
                    </button>
                  </div>
                )}

                <div className="mt-4 space-y-1.5">
                  {lovItems === undefined ? (
                    <span className="text-xs text-slate-400">Loading...</span>
                  ) : items.length === 0 ? (
                    <span className="text-xs text-slate-400">No values configured yet.</span>
                  ) : (
                    items.map((item: any) => {
                      const itemKey = `${section.key}:${item.code}`;
                      const isEditing = editingKey === itemKey;
                      return (
                        <div
                          key={item._id || itemKey}
                          className="flex items-center justify-between gap-2 rounded border border-slate-100 bg-slate-50/70 px-2.5 py-1.5 text-xs"
                        >
                          {isEditing ? (
                            <div className="flex flex-1 items-center gap-2">
                              <span className="font-mono text-[11px] text-slate-500">{item.code}</span>
                              <input
                                type="text"
                                value={editDescription}
                                onChange={(e) => setEditDescription(e.target.value)}
                                className="flex-1 rounded border border-slate-300 bg-white px-2 py-0.5 text-xs"
                              />
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => handleEditSave(section.key, item.code)}
                                className="text-green-600 hover:text-green-700"
                                title="Save"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingKey(null)}
                                className="text-slate-400 hover:text-slate-600"
                                title="Cancel"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[11px] text-slate-500">{item.code}</span>
                                <span className="font-medium text-slate-800">{item.description}</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingKey(itemKey);
                                    setEditDescription(item.description);
                                  }}
                                  className="text-slate-400 hover:text-blue-600"
                                  title={`Edit ${item.description}`}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                {item._id && !item.isSystem && (
                                  <button
                                    type="button"
                                    onClick={() => handleDelete(item._id)}
                                    className="text-slate-400 hover:text-red-600"
                                    title={`Delete ${item.description}`}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </main>
    </div>
  );
}
