"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { RecordsTable } from "../_records";

export default function BankTransferTemplatePage() {
  const [q, setQ] = useState("");
  return (
    <>
      <div className="flex items-center justify-between rounded border border-[#E4E7EC] bg-gradient-to-r from-[#F3F0FF] to-white px-4 py-3 text-sm text-slate-700">
        Create or edit a bank transfer template.
      </div>
      <label className="flex w-64 items-center gap-2 rounded border border-[#CBD5E0] bg-white px-2 py-1.5 text-xs">
        <Search className="h-3.5 w-3.5 text-slate-400" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by template name"
          className="flex-1 outline-none"
        />
      </label>
      <RecordsTable
        kind="settings.payroll.bank-transfer-template"
        fields={[
          { key: "template", label: "Template" },
          { key: "payComponent", label: "Pay Component" },
          {
            key: "transferType",
            label: "Transfer Type",
            options: ["NEFT", "RTGS", "IMPS", "Fund Transfer"],
          },
          { key: "bank", label: "Bank" },
          { key: "status", label: "Status", options: ["Active", "Inactive"] },
        ]}
        filter={(r) =>
          (r.template ?? "").toLowerCase().includes(q.trim().toLowerCase())
        }
        footer={(n) => `Total items: ${n}`}
      />
    </>
  );
}
