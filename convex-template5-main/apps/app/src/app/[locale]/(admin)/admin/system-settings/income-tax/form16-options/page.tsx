"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  Check,
  ConfigForm,
  LocalSave,
  SettingsScreen,
  btnOutline,
  card,
  field,
  financialYears,
} from "../../_parity/ui";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex items-center gap-3 text-xs">
      <span className="w-32 shrink-0 text-right text-[#6B7A90]">{label}</span>
      {children}
    </label>
  );
}

export default function Form16OptionsPage() {
  const years = financialYears();
  return (
    <SettingsScreen
      title="Form 16 Options"
      help="The Form 16 Options page enables you to configure the particulars of the person responsible for Form 16 and the preferences used while generating Form 16."
    >
      <ConfigForm
        configKey="settings.income-tax.form16-options"
        className={`${card} space-y-6 p-5`}
      >
        <div className="flex justify-end">
          <label className="text-xs text-[#6B7A90]">
            Financial Year
            <select className={`${field} ml-2`}>
              {years.map((y) => (
                <option key={y}>{`${y} - ${y + 1}`}</option>
              ))}
            </select>
          </label>
        </div>
        <section className="space-y-3">
          <h3 className="text-xs font-semibold">
            1. Particulars of the person responsible for form16
          </h3>
          <div className="grid gap-3 md:grid-cols-2">
            <Row label="Name">
              <input className={`${field} w-56`} />
            </Row>
            <Row label="Designation">
              <input className={`${field} w-56`} />
            </Row>
            <Row label="Father's Name">
              <input className={`${field} w-56`} />
            </Row>
            <Row label="Location">
              <input className={`${field} w-56`} />
            </Row>
            <span />
            <div className="pl-[140px]">
              <Check
                label="Use above location as signing location"
                defaultChecked
              />
            </div>
          </div>
        </section>
        <section className="space-y-3">
          <h3 className="text-xs font-semibold">2. Preferences</h3>
          <div className="grid gap-6 md:grid-cols-3">
            <div className="space-y-3">
              <p className="text-xs font-semibold">Form 16 Details</p>
              <Row label="TDS Circle Address">
                <input className={`${field} w-40`} />
              </Row>
              <Row label="Signing Date">
                <input type="date" className={`${field} w-40`} />
              </Row>
              <Row label="Generated Date">
                <input type="date" className={`${field} w-40`} />
              </Row>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold">Part B Configuration</p>
              <Check label="Show With Previous Employment" />
              <Check label="Show With Form12BA" defaultChecked />
              <Check label="Show Annexure B" defaultChecked />
              <Check label="Suppress Zero Tax" />
              <Check label="Enable Part B Verification Form" defaultChecked />
              <Check label="Show Employee Information in Part B" />
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold">Form 16 Generation</p>
              <Check label="Show Form16 Cover Page" />
              <Check label="Merge Part A and Part B" defaultChecked />
              <Check
                label="Use default appearance for the digital signature"
                defaultChecked
              />
              <Check
                label="Whether Form16 should be digitally signed"
                defaultChecked
              />
              <Check label="Show Digital Signature text in Part A Section" />
            </div>
          </div>
        </section>
        <div className="flex justify-center gap-2">
          <LocalSave />
          <Link href="/admin/payroll/admin/form16" className={btnOutline}>
            Back to Form 16
          </Link>
        </div>
      </ConfigForm>
    </SettingsScreen>
  );
}
