"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import ExcelJS from "exceljs";
import { Download, Loader2, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { WorkforceHeader } from "../workforce-header";

export default function HolidayListPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;
  const [year, setYear] = useState(2026);

  const holidays = useQuery(
    api.workforceAdmin.listHolidays,
    workspaceId ? { workspaceId, year } : "skip",
  );
  const addHoliday = useMutation(api.workforceAdmin.addHoliday);
  const deleteHoliday = useMutation(api.workforceAdmin.deleteHoliday);

  const [showAdd, setShowAdd] = useState(false);
  const [occasion, setOccasion] = useState("");
  const [date, setDate] = useState(`${year}-01-26`);
  const [isRestricted, setIsRestricted] = useState(false);
  const [location, setLocation] = useState("All Locations");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generalCount = (holidays ?? []).filter((h: any) => !h.isRestricted).length;
  const restrictedCount = (holidays ?? []).filter((h: any) => h.isRestricted).length;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceId) return;
    setError(null);
    if (!occasion.trim() || !date.trim()) {
      setError("Occasion and Date are required.");
      return;
    }
    setSaving(true);
    try {
      await addHoliday({
        workspaceId,
        year,
        occasion: occasion.trim(),
        date: date.trim(),
        isRestricted,
        location: location.trim() || "All Locations",
      });
      toast.success("Holiday added.");
      setShowAdd(false);
      setOccasion("");
    } catch (err: any) {
      setError(err?.message ?? "Failed to add holiday.");
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet(`Holidays ${year}`);
    ws.addRow(["Occasion", "Date", "Day", "Restricted Holiday", "Location"]);
    for (const h of holidays ?? []) {
      const dayName = new Date(`${h.date}T00:00:00Z`).toLocaleDateString(
        "en-US",
        { weekday: "long", timeZone: "UTC" },
      );
      ws.addRow([
        h.occasion,
        h.date,
        dayName,
        h.isRestricted ? "Yes" : "No",
        h.location ?? "All Locations",
      ]);
    }
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Holiday_List_${year}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <WorkforceHeader currentCategory="admin-tools" currentPageTitle="Holiday List" />
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-12">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-white"
            >
              <option value={2026}>Jan 2026 - Dec 2026</option>
              <option value={2025}>Jan 2025 - Dec 2025</option>
            </select>
            <span className="rounded bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#3557CA]">
              {generalCount} General Holidays
            </span>
            <span className="rounded bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
              {restrictedCount} Restricted Holidays
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setShowAdd(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#3557CA] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8]"
            >
              <Plus className="h-3.5 w-3.5" /> Add Holiday
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" /> Excel Export
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-2.5 font-semibold">#</th>
                <th className="px-4 py-2.5 font-semibold">Occasion</th>
                <th className="px-4 py-2.5 font-semibold">Date</th>
                <th className="px-4 py-2.5 font-semibold">Day</th>
                <th className="px-4 py-2.5 font-semibold">
                  Restricted Holiday
                </th>
                <th className="px-4 py-2.5 font-semibold">Location</th>
                <th className="px-4 py-2.5 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {holidays === undefined ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center">
                    <Loader2 className="h-5 w-5 animate-spin text-blue-600 mx-auto" />
                  </td>
                </tr>
              ) : holidays.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">
                    No holidays configured for {year}.
                  </td>
                </tr>
              ) : (
                holidays.map((h: any, idx: number) => {
                  const dayName = new Date(
                    `${h.date}T00:00:00Z`,
                  ).toLocaleDateString("en-US", {
                    weekday: "long",
                    timeZone: "UTC",
                  });
                  return (
                    <tr key={h._id} className="hover:bg-slate-50/50">
                      <td className="px-4 py-2.5">{idx + 1}</td>
                      <td className="px-4 py-2.5 font-medium text-slate-800">
                        {h.occasion}
                      </td>
                      <td className="px-4 py-2.5">{h.date}</td>
                      <td className="px-4 py-2.5">{dayName}</td>
                      <td className="px-4 py-2.5">
                        {h.isRestricted ? "Yes" : "No"}
                      </td>
                      <td className="px-4 py-2.5 text-slate-500">
                        {h.location || "All Locations"}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            workspaceId &&
                            deleteHoliday({ workspaceId, id: h._id })
                          }
                          className="text-slate-400 hover:text-red-600 p-1"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Add Holiday ({year})
              </h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="p-5 space-y-3.5">
              {error && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {error}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Occasion *
                </label>
                <input
                  type="text"
                  value={occasion}
                  onChange={(e) => setOccasion(e.target.value)}
                  placeholder="e.g., Republic Day"
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Date *
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Location
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={isRestricted}
                  onChange={(e) => setIsRestricted(e.target.checked)}
                />
                Restricted Holiday
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
