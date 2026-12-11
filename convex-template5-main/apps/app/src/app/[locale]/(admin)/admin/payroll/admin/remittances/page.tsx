"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { periodLabel, useParityConfig } from "../../_components/payroll-parity-ui";
import { Btn, Card, HelpLinks, HelpStrip, PayrollPage, currentPeriod } from "../ui";

type Entry = { bank: string; date: string; amount: string; remarks: string };

const SECTIONS = ["ESI Details", "PF Details", "Prof. Tax Details", "LWF Details"];
const input =
  "w-full rounded border border-[#CBD5E0] px-2 py-1.5 text-xs outline-none focus:border-[#3B5BDB]";

// Remittance details persisted per payroll period (config "payroll.remittances.<YYYY-MM>").
export default function RemittancesPage() {
  const [period, setPeriod] = useState(currentPeriod());
  const cfg = useParityConfig<Record<string, Entry>>(`payroll.remittances.${period}`, {});
  return (
    <PayrollPage tab="admin" title="Remittances">
      <HelpStrip>
        <p>
          The <b>Remittances</b> page enables you to update details of
          statutory payments (remittances done to the concerned authorities)
          made every month, such as <b>ESI</b> details, <b>PF</b> details,{" "}
          <b>Prof.Tax</b> details, etc.
        </p>
        <HelpLinks page="Remittances" />
      </HelpStrip>

      <label className="flex items-center gap-2 text-xs">
        Payroll Month
        <input
          type="month"
          value={period}
          onChange={(e) => e.target.value && setPeriod(e.target.value)}
          className="rounded border border-[#CBD5E0] px-2 py-1"
        />
        <span className="text-[#5A6A7C]">{periodLabel(period)}</span>
      </label>
      <Card key={`${period}-${cfg.loaded}`} className="max-w-4xl divide-y divide-[#E4E7EC]">
        {SECTIONS.map((s) => (
          <Section
            key={s}
            title={s}
            initial={cfg.value[s]}
            onSave={(entry) => cfg.save({ ...cfg.value, [s]: entry })}
          />
        ))}
      </Card>
    </PayrollPage>
  );
}

function Section({
  title: s,
  initial,
  onSave,
}: {
  title: string;
  initial?: Entry;
  onSave: (e: Entry) => void;
}) {
  const [v, setV] = useState<Entry>(initial ?? { bank: "", date: "", amount: "", remarks: "" });
  const bind = (k: keyof Entry) => ({
    value: v[k],
    onChange: (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value }),
  });
  return (
          <details className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-3 text-xs font-semibold text-[#1F2937]">
              {s}
              <ChevronDown className="h-3.5 w-3.5 transition group-open:rotate-180" />
            </summary>
            <div className="grid gap-3 px-3 pb-4 sm:grid-cols-2">
              <label className="space-y-1">
                <span className="text-[#5A6A7C]">Bank</span>
                <input className={input} placeholder="Please enter Bank name" {...bind("bank")} />
              </label>
              <label className="space-y-1">
                <span className="text-[#5A6A7C]">Date</span>
                <input type="date" className={input} aria-label="Please select date" {...bind("date")} />
              </label>
              <label className="space-y-1">
                <span className="text-[#5A6A7C]">Amount</span>
                <input type="number" className={input} placeholder="Please enter amount" {...bind("amount")} />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="text-[#5A6A7C]">Remarks</span>
                <textarea className={input} rows={2} {...bind("remarks")} />
              </label>
              <div>
                <Btn primary onClick={() => onSave(v)}>
                  Save
                </Btn>
              </div>
            </div>
          </details>
  );
}
