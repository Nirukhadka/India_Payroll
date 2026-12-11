"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { useParityRecords } from "../../_components/payroll-parity-ui";
import { Btn, Card, HelpLinks, HelpStrip, PayrollPage } from "../../admin/ui";
import { usePayComponents } from "../components";

export default function PayItemGroupPage() {
  const c = usePayComponents();
  // Custom groups (parityRecords "payroll.pay-item-group").
  const custom = useParityRecords<{ name: string; items: string[] }>("payroll.pay-item-group");
  const [draft, setDraft] = useState<{ name: string; items: string[] } | null>(null);
  const all = c ? [...new Set(["NET PAY", "GROSS", "TOTAL DEDUCTIONS", ...c.income, ...c.deduct, ...c.employer])] : [];
  const pf = c?.statutory.includes("PF") ? ["NET PAY", "TOTAL DEDUCTIONS", "PF", ...c.employer.filter((e) => /PF|EDLI/.test(e))] : [];
  const esi = c?.statutory.includes("ESI") ? ["NET PAY", "TOTAL DEDUCTIONS", "ESI", "EMPLOYER ESI CONTRIBUTION"] : [];
  const groups: [string, string, string[]][] = c
    ? [
        ["Payslip Group", "Salary", ["NET PAY", "GROSS", ...c.income, "TOTAL DEDUCTIONS", ...c.deduct, ...c.employer, "EMP EFFECTIVE WORKDAYS", "DAYS IN MONTH", "LOP"]],
        ["Reimbursement Group", "Reimbursement", []],
        ["Salary Master Group", "Salary Master", [...c.employer.slice(0, 1), ...c.income.map((n) => `FULL ${n}`), "ANNUAL CTC", "MONTHLY CTC"]],
        ["Gross Group", "Gross Group", ["NET PAY", "GROSS", ...c.income]],
        ["Deduction Group", "Deduction Group", ["NET PAY", "TOTAL DEDUCTIONS", ...c.deduct, ...c.employer]],
        ["One Time Payment Group", "One Time Payment Group", []],
        ["One Time Deduction Group", "One Time Deduction Group", []],
        ["Income Tax", "Income Tax", ["INCOME TAX"]],
        ["PF Group", "PF", pf],
        ["ESI Group", "ESI", esi],
        ["CTC Group", "CTC", ["GROSS", ...c.employer]],
      ]
    : [];

  return (
    <PayrollPage tab="setup" title="Pay Item Group">
      <HelpStrip>
        <p>
          The <b>Pay Item Groups</b> are logical groupings of Payroll
          components. The system provides system-defined groups and also the
          option to create your own. These Pay Item Groups help you to
          implement a series of steps in one quick stroke. For example,{" "}
          <b>Salary Master</b> is a commonly used group that includes all
          Salary Master items; <b>Gross</b> is a group that is a collection of
          all Income items. Click <b>Create Group</b> to create a new Group.
        </p>
        <HelpLinks page="Pay Items Group" />
      </HelpStrip>

      <div className="max-w-4xl space-y-3">
        <div className="flex justify-end">
          <Btn onClick={() => setDraft({ name: "", items: [] })}>Create Group</Btn>
        </div>
        {draft && (
          <Card className="space-y-2 p-3 text-xs">
            <input
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              placeholder="Group name"
              className="w-64 rounded border border-[#CBD5E0] px-2 py-1"
            />
            <div className="grid gap-1 sm:grid-cols-3">
              {all.map((i) => (
                <label key={i} className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={draft.items.includes(i)}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        items: e.target.checked ? [...draft.items, i] : draft.items.filter((x) => x !== i),
                      })
                    }
                  />
                  {i}
                </label>
              ))}
            </div>
            <div className="flex gap-2">
              <Btn
                primary
                disabled={!draft.name.trim()}
                onClick={async () => {
                  if (await custom.save({ name: draft.name.trim(), items: draft.items })) setDraft(null);
                }}
              >
                Save
              </Btn>
              <Btn onClick={() => setDraft(null)}>Cancel</Btn>
            </div>
          </Card>
        )}
        <Card className="divide-y divide-[#E4E7EC]">
          {c === undefined && <p className="py-10 text-center text-xs text-[#8A94A6]">Loading...</p>}
          {groups.map(([title, name, items]) => (
            <details key={title} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-3 text-xs font-semibold text-[#1F2937]">
                {title}
                <ChevronDown className="h-3.5 w-3.5 transition group-open:rotate-180" />
              </summary>
              <div className="px-3 pb-3 text-xs">
                <p className="mb-2 font-medium text-[#5A6A7C]">{name}</p>
                {items.length ? (
                  <ul className="grid gap-1 sm:grid-cols-3">
                    {items.map((i) => (
                      <li key={i}>{i}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[#8A94A6]">No records to view</p>
                )}
              </div>
            </details>
          ))}
          {custom.rows?.map((g) => (
            <details key={g._id} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-3 text-xs font-semibold text-[#1F2937]">
                {g.data.name}
                <ChevronDown className="h-3.5 w-3.5 transition group-open:rotate-180" />
              </summary>
              <div className="px-3 pb-3 text-xs">
                <ul className="grid gap-1 sm:grid-cols-3">
                  {g.data.items.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
                <button
                  type="button"
                  className="mt-2 text-[#E5484D] hover:underline"
                  onClick={() => confirm(`Delete group ${g.data.name}?`) && custom.remove(g._id)}
                >
                  Delete
                </button>
              </div>
            </details>
          ))}
        </Card>
      </div>
    </PayrollPage>
  );
}
