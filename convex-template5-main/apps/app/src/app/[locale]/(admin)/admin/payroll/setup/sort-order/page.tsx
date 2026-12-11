"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { ArrowDown, ArrowUp, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PayrollHeader } from "../../payroll-header";

export default function PayrollSortOrderPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;

  const components = useQuery(
    api.payrollSetup.listRepositoryComponents,
    workspaceId ? { workspaceId } : "skip",
  );
  const saveSortOrder = useMutation(api.payrollSetup.updateSortOrder);

  const [search, setSearch] = useState("");
  const [ordered, setOrdered] = useState<
    { _id: Id<"payrollRepositoryComponents">; name: string; code: string; parentGroup: string }[]
  >([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (components) {
      setOrdered(
        components.map((c) => ({
          _id: c._id,
          name: c.name,
          code: c.code,
          parentGroup: c.parentGroup,
        })),
      );
    }
  }, [components]);

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= ordered.length) return;
    const next = [...ordered];
    const tmp = next[idx]!;
    next[idx] = next[target]!;
    next[target] = tmp;
    setOrdered(next);
  };

  const handleSave = async () => {
    if (!workspaceId) return;
    setSaving(true);
    try {
      await saveSortOrder({
        workspaceId,
        orderedIds: ordered.map((o) => o._id),
      });
      toast.success("Sort order saved.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const visible = ordered.filter(
    (o) =>
      !search.trim() ||
      o.name.toLowerCase().includes(search.toLowerCase()) ||
      o.code.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <PayrollHeader currentTab="setup" currentSubTitle="Sort Order" />
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-16">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-64">
            <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search Component"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs outline-none"
            />
          </div>
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                if (components) {
                  setOrdered(
                    components.map((c) => ({
                      _id: c._id,
                      name: c.name,
                      code: c.code,
                      parentGroup: c.parentGroup,
                    })),
                  );
                }
              }}
              className="rounded border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Revert Changes
            </button>
            <button
              type="button"
              disabled={saving || ordered.length === 0}
              onClick={handleSave}
              className="rounded bg-[#3557CA] px-3.5 py-1.5 font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white divide-y divide-slate-100 text-xs">
          {visible.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              No repository components found. Add components in Payroll Repository first.
            </div>
          ) : (
            visible.map((item, idx) => (
              <div
                key={item._id}
                className="flex items-center justify-between px-4 py-2.5"
              >
                <div>
                  <span className="font-semibold text-slate-900">
                    {idx + 1}. {item.name}
                  </span>{" "}
                  <span className="text-slate-500">
                    ({item.code} · {item.parentGroup})
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => move(idx, -1)}
                    className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === visible.length - 1}
                    onClick={() => move(idx, 1)}
                    className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
