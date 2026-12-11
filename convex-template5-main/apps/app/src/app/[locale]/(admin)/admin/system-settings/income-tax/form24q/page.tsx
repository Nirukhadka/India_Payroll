"use client";

import Link from "next/link";
import {
  Check,
  ConfigForm,
  LocalSave,
  SettingsScreen,
  btnOutline,
  card,
  field,
} from "../../_parity/ui";

const yesNo = ["Select", "Yes", "No"];

function Inputs({ items }: { items: (string | [string, string[]])[] }) {
  return (
    <div className="grid gap-x-10 gap-y-3 md:grid-cols-2">
      {items.map((it) => {
        const [label, opts] = typeof it === "string" ? [it, null] : it;
        return (
          <label key={label} className="flex items-center gap-3 text-xs">
            <span className="w-44 shrink-0 text-right text-[#6B7A90]">
              {label}
            </span>
            {opts ? (
              <select className={`${field} w-56`}>
                {opts.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            ) : (
              <input className={`${field} w-56`} />
            )}
          </label>
        );
      })}
    </div>
  );
}

const address: (string | [string, string[]])[] = [
  "Flat No",
  "Name of Premises / Building",
  "Road / Street / Lane",
  "Area / Location",
  "Town / City / District",
  ["State", ["Select"]],
  "PIN Code",
  "STD Code",
  "Telephone No",
  "Email",
];

export default function Form24QPage() {
  return (
    <SettingsScreen
      title="Form 138 (Form 24Q)"
      help="The Form 138 (Form 24Q) page provides options to configure settings such as return particulars, employer details, responsible person details, and preferences."
    >
      <ConfigForm
        configKey="settings.income-tax.form24q"
        className={`${card} space-y-6 p-5`}
      >
        <section className="space-y-3">
          <h3 className="text-xs font-semibold">1. Particulars of Return</h3>
          <Inputs
            items={[
              [
                "Type Of Deductor",
                [
                  "ARTIFICIAL JURIDICAL PERSON",
                  "COMPANY",
                  "FIRM",
                  "INDIVIDUAL/HUF",
                  "ASSOCIATION OF PERSONS (AOP)",
                  "BODY OF INDIVIDUALS",
                  "CENTRAL GOVERNMENT",
                  "STATE GOVERNMENT",
                ],
              ],
              [
                "Payment Section Code",
                [
                  "Payments made to employees other than Govt. employees",
                  "Payments made to Govt. employees",
                ],
              ],
            ]}
          />
        </section>
        <section className="space-y-3">
          <h3 className="text-xs font-semibold">
            2. Particulars of Deductor (Employer)
          </h3>
          <Inputs
            items={[
              ["Has Address Changed Since Last Return", yesNo],
              "Branch / Division",
              ...address,
            ]}
          />
        </section>
        <section className="space-y-3">
          <h3 className="text-xs font-semibold">
            3. Particulars of the Person Responsible for Deduction of Tax
          </h3>
          <Inputs
            items={[
              "Name",
              "Designation",
              ["Has Address Changed Since Last Return", yesNo],
              ...address,
              "Mobile No",
              "PAN No",
            ]}
          />
        </section>
        <section className="space-y-2">
          <h3 className="text-xs font-semibold">4. Preferences</h3>
          <div className="grid gap-2 md:grid-cols-2">
            <Check label="Suppress Zero Gross Income" />
            <Check label="Suppress Zero IT in Annexure I" />
            <Check label="Suppress Address in Annexure II" />
            <Check label="Suppress Zero IT in Annexure II" />
            <Check label="Exclude Employees Without PAN and Zero IT in eTds" />
            <Check label="Split annexure I into multiple sheets based on challan allocation" />
            <Check label="Form 138" />
            <Check label="Form 138 Annexure 1" />
            <Check label="Form 138 Annexure 2" />
            <Check label="Form 27A" />
            <Check label="Include Zero IT in eTds" />
          </div>
        </section>
        <div className="flex justify-center gap-2">
          <LocalSave />
          <Link href="/admin/payroll/admin/form24q" className={btnOutline}>
            Back to Form 138
          </Link>
        </div>
      </ConfigForm>
    </SettingsScreen>
  );
}
