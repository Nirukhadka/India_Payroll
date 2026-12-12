"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { CheckCircle2, Files, Inbox, Settings, Star, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DEDICATED_REPORT_ROUTES } from "./dedicated-routes";
import { ReportsHeader } from "./reports-header";
import {
  type ReportCategoryDefinition,
  REPORTS_REGISTRY,
} from "./reports-registry";

const INDIAN_STATES = [
  "Andhra Pradesh",
  "Delhi",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Karnataka",
  "Kerala",
  "Maharashtra",
  "Rajasthan",
  "Tamil Nadu",
  "Telangana",
  "Uttar Pradesh",
  "West Bengal",
];

export default function ReportsGalleryPage() {
  const { current, workspaces } = useWorkspace();
  const effectiveWorkspaceId = current ?? workspaces[0]?._id;

  const [activeTab, setActiveTab] = useState<"all" | "favorites">("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStates, setSelectedStates] = useState<string[]>([
    "Karnataka",
  ]);
  const [draftStates, setDraftStates] = useState<string[]>([]);
  const router = useRouter();
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(true);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);

  // Help collapse state persistence
  useEffect(() => {
    const saved = localStorage.getItem("indiapay_reports_gallery_help_open");
    if (saved !== null) {
      setIsHelpOpen(saved === "true");
    }
    const states = localStorage.getItem("indiapay_reports_states");
    if (states) setSelectedStates(JSON.parse(states) as string[]);
  }, []);

  const handleToggleHelp = () => {
    setIsHelpOpen((prev) => {
      const next = !prev;
      localStorage.setItem("indiapay_reports_gallery_help_open", String(next));
      return next;
    });
  };

  // Convex Queries and Mutations (Exact functions in reports.ts)
  const favorites = useQuery(
    api.reports.listUserFavorites,
    effectiveWorkspaceId ? { workspaceId: effectiveWorkspaceId } : "skip",
  );
  const toggleFavoriteMutation = useMutation(api.reports.toggleFavorite);

  // Set of favorited report IDs for fast lookup
  const favoriteIds = new Set<string>(favorites || []);

  const handleToggleFavorite = async (
    e: React.MouseEvent,
    reportId: string,
  ) => {
    e.stopPropagation();
    if (!effectiveWorkspaceId) return;

    try {
      const res = await toggleFavoriteMutation({
        workspaceId: effectiveWorkspaceId,
        reportId,
      });
      setActionSuccessMsg(
        res.isFavorite
          ? "Report added to your Favorites!"
          : "Report removed from your Favorites.",
      );
      setTimeout(() => setActionSuccessMsg(null), 3000);
    } catch (err: unknown) {
      console.error("Failed to toggle report favorite:", err);
    }
  };

  // Filter Categories & Reports (state-specific categories follow the
  // "Organize reports as per company location" selection, like greytHR)
  const STATE_SPECIFIC = ["Karnataka", "Tamil Nadu", "Maharashtra"];
  const filteredCategories: ReportCategoryDefinition[] = REPORTS_REGISTRY.map(
    (cat) => {
      let repList = cat.reports;

      const catState = STATE_SPECIFIC.find((s) => cat.category.includes(s));
      if (catState && !selectedStates.includes(catState)) {
        repList = [];
      }

      if (activeTab === "favorites") {
        repList = repList.filter((r) => favoriteIds.has(r.id));
      }

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        repList = repList.filter(
          (r) =>
            r.name.toLowerCase().includes(q) ||
            cat.category.toLowerCase().includes(q),
        );
      }

      return { ...cat, reports: repList };
    },
  ).filter((cat) => cat.reports.length > 0);

  // greytHR masonry: each card goes into the currently shortest of 3 columns
  const columns = ["left", "middle", "right"].map((id) => ({
    id,
    cats: [] as ReportCategoryDefinition[],
    height: 0,
  }));
  for (const cat of filteredCategories) {
    const col = columns.reduce((a, b) => (b.height < a.height ? b : a));
    col.cats.push(cat);
    col.height += 3 + cat.reports.length;
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F5F6F8] text-slate-800">
      {/* Top Header matching greytHR */}
      <ReportsHeader
        currentPageTitle="Reports Gallery"
        onHelpToggle={handleToggleHelp}
        isHelpOpen={isHelpOpen}
      />

      <div className="w-full px-6 py-4 space-y-4 pb-16">
        {isHelpOpen ? (
          <div className="relative rounded border border-[#D6E4F0] bg-[#F0F7FC] px-4 py-3 text-xs text-slate-700">
            <button
              type="button"
              onClick={handleToggleHelp}
              className="absolute right-4 top-3 text-xs font-medium text-[#3B5BDB] hover:underline"
            >
              Hide Help
            </button>
            <div className="space-y-1.5 pr-20 leading-relaxed">
              <p>
                The <span className="font-semibold">Reports Gallery</span> page
                helps you to view and generate reports under various categories.
                You can download the reports in PDF, XLS, or Doc formats. All
                the reports are completely customizable.
              </p>
              <p>
                The page also lets you mark the report as a favorite you
                frequently generate. The{" "}
                <span className="font-semibold">Favorites</span> option saves
                you time by giving you access to your favorite reports
                separately.
              </p>
              <p>
                Explore the Reports Gallery page with{" "}
                <span className="text-sky-600">Help-Doc</span> and{" "}
                <span className="text-sky-600">FAQs</span>.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleToggleHelp}
              className="text-xs font-medium text-[#3B5BDB] hover:underline"
            >
              Show Help
            </button>
          </div>
        )}

        {actionSuccessMsg && (
          <div className="flex items-center gap-2 rounded border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>{actionSuccessMsg}</span>
          </div>
        )}

        {/* Toolbar: search (left) | All Reports / Favorites (centre) | state chip + gear (right) */}
        <div className="grid grid-cols-1 items-center gap-3 pt-2 md:grid-cols-3">
          <input
            type="text"
            placeholder="search"
            aria-label="Search reports"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded border border-[#CBD5E0] bg-white px-2.5 py-1.5 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-[#3B5BDB] md:w-56"
          />

          {/* greytHR highlights the option you can switch to */}
          <div className="flex justify-center">
            {(
              [
                ["all", "All Reports"],
                ["favorites", "Favorites"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`flex items-center gap-1 border px-3 py-1.5 text-xs first:rounded-l last:rounded-r ${
                  activeTab === key
                    ? "border-[#CBD5E0] bg-white text-slate-600"
                    : "border-[#3B5BDB] bg-[#3B5BDB] text-white"
                }`}
              >
                {key === "favorites" && (
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                )}
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setDraftStates(selectedStates);
                setIsLocationModalOpen(true);
              }}
              className="flex w-40 items-center justify-between rounded border border-[#CBD5E0] bg-white px-2.5 py-1.5 text-xs text-slate-700"
              title={selectedStates.join(", ")}
            >
              <span className="truncate">
                {selectedStates.length ? `${selectedStates[0]} ...` : "Select"}
              </span>
              <Settings className="h-3.5 w-3.5 text-slate-400" />
            </button>
          </div>
        </div>

        {filteredCategories.length === 0 ? (
          <div className="rounded border border-[#E4E7EC] bg-white p-12 text-center">
            <Inbox className="mx-auto mb-2 h-8 w-8 text-slate-300" />
            <p className="text-xs text-slate-500">
              {activeTab === "favorites"
                ? "No favorite reports. Click the star next to a report to add it to Favorites."
                : "No records to view"}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
            {columns.map((col) => (
              <div key={col.id} className="flex flex-col gap-5">
                {col.cats.map((catGroup) => (
                  <div
                    key={catGroup.category}
                    className="overflow-hidden rounded-sm border border-[#B9D4E6] bg-white"
                  >
                    <div className="flex items-center gap-2 bg-[#0F72A5] px-3 py-2 text-white">
                      <Files className="h-4 w-4 shrink-0" />
                      <h3 className="truncate text-[13px] font-semibold">
                        {catGroup.category}
                      </h3>
                    </div>
                    <ul className="py-1.5">
                      {catGroup.reports.map((report) => {
                        const isFav = favoriteIds.has(report.id);
                        return (
                          <li key={report.id} className="px-3 py-1 text-[13px]">
                            <button
                              type="button"
                              onClick={() =>
                                router.push(
                                  DEDICATED_REPORT_ROUTES[report.name] ??
                                    `/admin/reports/view/${report.id}`,
                                )
                              }
                              className="text-left text-slate-800 hover:text-[#0F72A5] hover:underline"
                            >
                              {report.name}
                            </button>
                            <button
                              type="button"
                              onClick={(e) =>
                                handleToggleFavorite(e, report.id)
                              }
                              className="ml-1 inline-flex align-[-2px] text-slate-400 hover:text-amber-500"
                              title={
                                isFav ? "Remove Favorite" : "Add to Favorites"
                              }
                              aria-label={
                                isFav
                                  ? `Remove ${report.name} from Favorites`
                                  : `Add ${report.name} to Favorites`
                              }
                            >
                              <Star
                                className={`h-3.5 w-3.5 ${isFav ? "fill-amber-400 text-amber-400" : ""}`}
                              />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}

        {/* Organize reports as per company location */}
        {isLocationModalOpen && (
          <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 pt-32">
            <div className="w-full max-w-md rounded bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-[#E4E7EC] px-4 py-3">
                <h3 className="text-base font-semibold text-slate-700">
                  Organize reports as per company location
                </h3>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => setIsLocationModalOpen(false)}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-4 px-4 py-4 text-xs text-slate-600">
                <p>
                  Choose location(s) based on where your organization is
                  established. As per the location(s) you choose, the relevant
                  statutory reports are sorted out and displayed.
                </p>
                <div className="flex items-start gap-3">
                  <span className="w-14 pt-1.5 text-right">States</span>
                  <div className="flex flex-1 flex-wrap gap-1.5 rounded border border-[#CBD5E0] p-1.5">
                    {INDIAN_STATES.map((st) => {
                      const on = draftStates.includes(st);
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() =>
                            setDraftStates((prev) =>
                              on ? prev.filter((x) => x !== st) : [...prev, st],
                            )
                          }
                          className={`rounded border px-1.5 py-0.5 ${
                            on
                              ? "border-slate-400 bg-slate-100 text-slate-800"
                              : "border-transparent text-slate-400 hover:text-slate-700"
                          }`}
                        >
                          {on && "× "}
                          {st}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className="flex justify-center border-t border-[#E4E7EC] bg-[#F5F6F8] py-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStates(draftStates);
                    localStorage.setItem(
                      "indiapay_reports_states",
                      JSON.stringify(draftStates),
                    );
                    setIsLocationModalOpen(false);
                  }}
                  className="rounded bg-[#3B5BDB] px-5 py-1.5 text-xs font-medium text-white hover:bg-[#3451c7]"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
