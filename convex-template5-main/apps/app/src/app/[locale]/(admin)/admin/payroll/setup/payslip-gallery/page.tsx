"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { CheckCircle2, Eye, FileText, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PayrollHeader } from "../../payroll-header";

const TEMPLATES = [
  { id: "popular-2", name: "Popular #2", desc: "Classic bordered A4 serif payslip (GreytHR standard)" },
  { id: "teddy", name: "Teddy", desc: "Compact single-page summary with clean borders" },
  { id: "teddy-ytd", name: "Teddy with YTD", desc: "Includes Year-To-Date earnings & deductions" },
  { id: "teddy-master", name: "Teddy with Master", desc: "Includes Master & Actual columns side-by-side" },
  { id: "yeti", name: "Yeti", desc: "Minimalist monochrome payroll layout" },
  { id: "popular-1", name: "Popular #1", desc: "Traditional two-column employee header" },
  { id: "modern-1", name: "Modern #1", desc: "Clean header with accent rule" },
  { id: "modern-2", name: "Modern #2", desc: "Structured grid with statutory summary" },
  { id: "popular-3", name: "Popular #3", desc: "Detailed breakdown with leave & attendance" },
];

export default function PayslipGalleryPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;

  const setting = useQuery(
    api.payrollSetup.getPayslipGallerySetting,
    workspaceId ? { workspaceId } : "skip",
  );
  const selectTemplate = useMutation(api.payrollSetup.selectPayslipTemplate);
  const [previewTpl, setPreviewTpl] = useState<(typeof TEMPLATES)[number] | null>(null);

  const activeId = setting?.selectedTemplateId ?? "popular-2";

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <PayrollHeader currentTab="setup" currentSubTitle="Payslip Gallery" />
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-16">
        <h2 className="text-sm font-bold text-slate-900">Payslip Gallery</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {TEMPLATES.map((tpl) => {
            const isSelected = activeId === tpl.id;
            return (
              <div
                key={tpl.id}
                className={`rounded-lg border bg-white p-4 shadow-2xs space-y-3 ${
                  isSelected ? "border-[#3557CA] ring-1 ring-[#3557CA]" : "border-slate-200"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                    <FileText className="h-4 w-4 text-[#3557CA]" />
                    <span>{tpl.name}</span>
                  </div>
                  {isSelected && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="h-3 w-3" /> Active
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">{tpl.desc}</p>
                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setPreviewTpl(tpl)}
                    className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" /> Preview Template
                  </button>
                  {!isSelected && (
                    <button
                      type="button"
                      onClick={async () => {
                        if (!workspaceId) return;
                        await selectTemplate({
                          workspaceId,
                          selectedTemplateId: tpl.id,
                        });
                        toast.success(`Selected ${tpl.name} as default payslip template.`);
                      }}
                      className="rounded bg-[#3557CA] px-3 py-1 text-xs font-semibold text-white hover:bg-[#2a46a8] cursor-pointer"
                    >
                      Use Template
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {previewTpl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h3 className="text-sm font-bold text-slate-900">
                Preview: {previewTpl.name}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewTpl(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="rounded border border-slate-300 p-4 font-serif text-[11px] space-y-2 bg-white">
              <div className="text-center font-bold text-sm">
                IndiaPay Enterprise Private Limited
              </div>
              <div className="text-center font-semibold">
                Payslip for the month of Nov 2026 ({previewTpl.name})
              </div>
              <div className="border-t border-b border-slate-300 py-2 grid grid-cols-2 gap-2">
                <div>Name: Sample Employee</div>
                <div>Employee No: EMP-001</div>
              </div>
              <div className="text-center text-slate-500 italic pt-2">
                This is a system generated payslip and does not require signature.
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewTpl(null)}
                className="rounded border border-slate-300 px-4 py-1.5 font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
