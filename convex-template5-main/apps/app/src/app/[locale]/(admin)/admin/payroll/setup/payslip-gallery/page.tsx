"use client";

import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { Eye, X } from "lucide-react";
import { useState } from "react";
import { useParityConfig } from "../../_components/payroll-parity-ui";
import { Btn, Card, HelpLinks, HelpStrip, PayrollPage, useWs } from "../../admin/ui";

type Tpl = { name: string; desc: string; vertical?: boolean; ytd?: boolean; tds?: boolean; master?: boolean };
const TEMPLATES: Tpl[] = [
  { name: "Popular #2", desc: "Income / deduction columns in horizontal layout and configurable Header and Footer Section" },
  { name: "Teddy", tds: true, desc: "Income / deduction columns in horizontal layout with TDS information and configurable Header and Footer Section" },
  { name: "Teddy with YTD", tds: true, ytd: true, desc: "Income / deduction columns in horizontal layout with TDS information, Year To Date (YTD) information and configurable Header and Footer Section" },
  { name: "Teddy with Master", tds: true, master: true, desc: "Income / deduction columns in horizontal layout with TDS information, salary master information and configurable Header and Footer Section" },
  { name: "Yeti", ytd: true, desc: "Income / deduction columns in horizontal layout with Year To Date (YTD) information and configurable Header and Footer Section" },
  { name: "Popular #1", master: true, desc: "Income / deduction columns in horizontal layout with salary master information" },
  { name: "Modern #1", vertical: true, desc: "Income / deduction in vertical format (single column) and configurable Header and Footer Section" },
  { name: "Modern #2", vertical: true, ytd: true, desc: "Income / deduction in vertical format (single column) with Year To Date (YTD) information" },
  { name: "Popular #3", master: true, desc: "Income/deduction columns in a horizontal layout with salary master information and configurable Header and Footer Section" },
];

function Thumb({ t }: { t: Tpl }) {
  const bar = "h-1 rounded bg-slate-300";
  return (
    <div className="h-24 w-28 shrink-0 space-y-1 border border-[#E4E7EC] bg-white p-1.5">
      <div className="h-1.5 w-2/3 rounded bg-slate-500" />
      <div className={`${bar} w-full`} />
      <div className={t.vertical ? "space-y-1" : "grid grid-cols-2 gap-1"}>
        {Array.from({ length: t.vertical ? 8 : 10 }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: decorative
          <div key={i} className={bar} />
        ))}
      </div>
      {t.tds && <div className="h-2 rounded bg-slate-200" />}
    </div>
  );
}

function Preview({ t, company, onClose }: { t: Tpl; company: string; onClose: () => void }) {
  const cols = ["Description", t.master && "Master", "Amount", t.ytd && "YTD"].filter(Boolean) as string[];
  const Section = ({ title, items }: { title: string; items: string[] }) => (
    <table className="w-full text-[11px]">
      <thead className="bg-[#EEF1F6]">
        <tr>
          {cols.map((c, i) => (
            <th key={c} className={`px-2 py-1 ${i ? "text-right" : "text-left"}`}>
              {i ? c : title}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {items.map((it) => (
          <tr key={it} className="border-t border-[#EEF1F6]">
            {cols.map((c, i) => (
              <td key={c} className={`px-2 py-1 ${i ? "text-right text-slate-400" : ""}`}>
                {i ? "0.00" : it}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <Card className="max-h-[90vh] w-full max-w-3xl overflow-auto">
        <div className="flex items-center justify-between border-b border-[#E4E7EC] px-4 py-2">
          <h3 className="text-sm font-semibold">Preview Template: {t.name}</h3>
          <button type="button" onClick={onClose} aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-3 p-4 text-xs">
          <div className="text-center">
            <p className="text-sm font-bold">{company}</p>
            <p className="text-[#5A6A7C]">Payslip for the month</p>
          </div>
          <div className={t.vertical ? "space-y-3" : "grid grid-cols-2 gap-3"}>
            <Section title="Earnings" items={["Basic", "HRA", "Special Allowance"]} />
            <Section title="Deductions" items={["PF", "Prof Tax", "Income Tax"]} />
          </div>
          <p className="border-t border-[#E4E7EC] pt-2 font-semibold">Net Pay</p>
          {t.tds && <Section title="Income Tax Worksheet" items={["Taxable Income", "Tax Payable", "Tax Deducted Till Date"]} />}
          <p className="text-center text-[10px] text-[#8A94A6]">Footer section (configurable)</p>
        </div>
      </Card>
    </div>
  );
}

export default function PayslipGalleryPage() {
  const ws = useWs();
  const company = useQuery(api.systemSettings.getCompanySettings, ws ? { workspaceId: ws } : "skip");
  const [preview, setPreview] = useState<Tpl>();
  const selected = useParityConfig<string | null>("payroll.setup.payslip-template", null);

  return (
    <PayrollPage tab="setup" title="Payslip Gallery">
      <HelpStrip>
        <p>
          <b>Payslip</b> is a slip of paper distributed to employees every
          month, which gives the breakup of income, deductions, loss of pay,
          leave days, etc. A payslip helps an employee understand what salary
          has been paid out, to whom, and how. These days, payslips can also
          be emailed to employees or can be published on the website. The{" "}
          <b>Payslip Gallery</b> page displays the set of commonly used{" "}
          <b>Payslip templates</b> for you. Select the one that best suits your
          requirements.
        </p>
        <HelpLinks page="Payslip Gallery" />
      </HelpStrip>

      <div className="grid gap-4 md:grid-cols-2">
        {TEMPLATES.map((t) => (
          <Card key={t.name} className="flex gap-4 p-4">
            <Thumb t={t} />
            <div className="flex flex-1 flex-col">
              <h3 className="text-center text-sm font-semibold text-[#5A6A7C]">{t.name}</h3>
              <p className="mt-2 flex-1 text-[11px] text-[#5A6A7C]">{t.desc}</p>
              <div className="mt-3 flex justify-center gap-2">
                <Btn onClick={() => setPreview(t)}>
                  <Eye className="mr-1 inline h-3 w-3" />
                  Preview Template
                </Btn>
                {selected.value === t.name ? (
                  <span className="self-center text-xs font-semibold text-[#2F9E44]">Selected</span>
                ) : (
                  <Btn primary onClick={() => selected.save(t.name, `${t.name} selected`)}>
                    Select
                  </Btn>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>

      {preview && (
        <Preview t={preview} company={company?.companyName ?? ""} onClose={() => setPreview(undefined)} />
      )}
    </PayrollPage>
  );
}
