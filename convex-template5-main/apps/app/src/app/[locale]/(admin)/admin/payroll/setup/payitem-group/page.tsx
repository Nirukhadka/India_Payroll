"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { ChevronDown, ChevronRight, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PayrollHeader } from "../../payroll-header";

export default function PayItemGroupPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;

  const groups = useQuery(
    api.payrollSetup.listPayItemGroups,
    workspaceId ? { workspaceId } : "skip",
  );
  const saveGroup = useMutation(api.payrollSetup.savePayItemGroup);
  const deleteGroup = useMutation(api.payrollSetup.deletePayItemGroup);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<Id<"payrollPayItemGroups"> | null>(null);
  const [groupName, setGroupName] = useState("");
  const [description, setDescription] = useState("");
  const [itemsText, setItemsText] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!workspaceId) return;
    if (!groupName.trim()) {
      toast.error("Group Name is required");
      return;
    }
    setSaving(true);
    try {
      const items = itemsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      await saveGroup({
        workspaceId,
        groupId: editingId ?? undefined,
        groupName: groupName.trim(),
        description: description.trim() || undefined,
        items,
      });
      toast.success("Pay Item Group saved.");
      setModalOpen(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <PayrollHeader currentTab="setup" currentSubTitle="Pay Item Group" />
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-16">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Pay Item Group</h2>
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setGroupName("");
              setDescription("");
              setItemsText("");
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded bg-[#3557CA] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Create Group
          </button>
        </div>

        <div className="space-y-2">
          {!groups || groups.length === 0 ? (
            <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
              No Pay Item Groups configured yet. Click &ldquo;Create Group&rdquo; to add one.
            </div>
          ) : (
            groups.map((g) => {
              const isOpen = expandedId === g._id;
              return (
                <div
                  key={g._id}
                  className="rounded-lg border border-slate-200 bg-white shadow-2xs"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : g._id)}
                    className="flex w-full items-center justify-between px-4 py-3 text-left text-xs cursor-pointer hover:bg-slate-50"
                  >
                    <div className="flex items-center gap-2.5">
                      {isOpen ? (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-slate-400" />
                      )}
                      <span className="font-semibold text-slate-900">
                        {g.groupName}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        ({g.items.length} items)
                      </span>
                    </div>
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-100 bg-slate-50/50 px-4 py-3 text-xs space-y-2">
                      {g.description && (
                        <p className="text-slate-600">{g.description}</p>
                      )}
                      <div className="flex flex-wrap gap-1.5">
                        {g.items.length === 0 ? (
                          <span className="text-slate-400">No items</span>
                        ) : (
                          g.items.map((it) => (
                            <span
                              key={it}
                              className="rounded bg-white border border-slate-200 px-2 py-0.5 text-[11px]"
                            >
                              {it}
                            </span>
                          ))
                        )}
                      </div>
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(g._id);
                            setGroupName(g.groupName);
                            setDescription(g.description ?? "");
                            setItemsText(g.items.join(", "));
                            setModalOpen(true);
                          }}
                          className="rounded border border-slate-300 bg-white px-3 py-1 font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            workspaceId &&
                            deleteGroup({ workspaceId, groupId: g._id })
                          }
                          className="inline-flex items-center gap-1 rounded border border-rose-200 bg-white px-3 py-1 font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {editingId ? "Edit Pay Item Group" : "Create Pay Item Group"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Group Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g., Payslip Group"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Items (comma-separated)
                </label>
                <textarea
                  rows={2}
                  placeholder="BASIC, HRA, SPECIAL ALLOWANCE"
                  value={itemsText}
                  onChange={(e) => setItemsText(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-sky-500"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded border border-slate-300 px-4 py-1.5 font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="rounded bg-[#3557CA] px-4 py-1.5 font-semibold text-white hover:bg-[#2a46a8] cursor-pointer"
              >
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
