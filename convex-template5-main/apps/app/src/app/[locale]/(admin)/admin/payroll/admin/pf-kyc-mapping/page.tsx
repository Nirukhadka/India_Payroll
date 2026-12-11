"use client";

import { toast } from "sonner";
import { AdminPayrollShell } from "../_components/AdminPayrollShell";

export default function PfKycMappingPage() {
  return (
    <AdminPayrollShell title="PF KYC Mapping">
      <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-4 text-xs">
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => toast.info("Generated PF KYC mapping file.")}
            className="rounded bg-[#3557CA] px-3 py-1.5 font-semibold text-white hover:bg-[#2a46a8] cursor-pointer"
          >
            Generate KYC
          </button>
        </div>
        <div className="rounded border border-slate-200 bg-slate-50 p-8 text-center text-slate-500">
          Total Items: 0 — No PF KYC mapping records found.
        </div>
      </div>
    </AdminPayrollShell>
  );
}
