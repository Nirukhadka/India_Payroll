"use client";

import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useState } from "react";
import { HelpStrip, btnOutline } from "../../../_hr-kit/hr-kit";
import { ConfigForm } from "../../_parity/ui";
import { LogoUpload, SaveButton, SimpleTable, inputCls } from "../../_ui";

const TABS = ["CompanyInfo", "IT Options", "Challan Details"] as const;
const CONTACT: [string, string][] = [
  ["Address Line 1", "Email Id"],
  ["Address Line 2", "Mobile No"],
  ["City", "Phone No1"],
  ["Country", "Phone No2"],
  ["State", "Fax No"],
  ["PIN", "Ext"],
];
const OTHER = ["Establishment ID", "Payer ID", "Payer QID", "IBAN"];

function Field({ label }: { label: string }) {
  const select = label === "Country" || label === "State";
  return (
    <label className="flex items-center gap-4 text-xs text-slate-600">
      <span className="w-40 shrink-0">{label}</span>
      {select ? (
        <select aria-label={label} className={inputCls} defaultValue="">
          <option value="">---Select---</option>
        </select>
      ) : (
        <input aria-label={label} className={inputCls} />
      )}
    </label>
  );
}

export default function MultiCompanyInfoPage() {
  const company = useQuery(api.systemSettings.getCompanySettings, {});
  const [tab, setTab] = useState<(typeof TABS)[number]>("CompanyInfo");
  const [logo, setLogo] = useState<File | null>(null);
  return (
    <>
      <HelpStrip
        explore={
          <>
            Explore greytHR by <span className="text-sky-600">Help-Doc</span>,
            watching <span className="text-sky-600">How-to Videos</span> and{" "}
            <span className="text-sky-600">FAQ</span>.
          </>
        }
      >
        <p>
          The Multi-Company Info page lets you set up information related to
          multiple clients you work with. You can later access these data using
          a single account of greytHR. You can even activate or deactivate the
          clients as per your requirement. You can further generate consolidated
          reports or reports specific to these clients.
        </p>
      </HelpStrip>
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-6 text-xs text-slate-700">
          Company
          <select aria-label="Company" className={inputCls}>
            {company?.companyName && <option>{company.companyName}</option>}
          </select>
        </label>
        <div className="flex gap-2">
          {["Activate", "De-Activate"].map((b) => (
            <button
              key={b}
              type="button"
              disabled
              title="This workspace has a single company"
              className={`${btnOutline} opacity-50`}
            >
              {b}
            </button>
          ))}
        </div>
      </div>
      <div className="rounded border border-[#E4E7EC] bg-white">
        <div className="flex gap-1 border-b border-[#E4E7EC] bg-[#F8FAFC] px-2 pt-2 text-xs">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-4 py-2 ${tab === t ? "-mb-px rounded-t border border-[#E4E7EC] border-b-white bg-white text-slate-800" : "text-sky-600"}`}
            >
              {t}
            </button>
          ))}
        </div>
        <ConfigForm
          configKey="settings.general.multi-company"
          className="space-y-4 p-5"
        >
          <div className={tab === "CompanyInfo" ? "space-y-4" : "hidden"}>
            <h3 className="text-sm font-semibold text-slate-800">
              Company Contact Details
            </h3>
            <div className="flex items-start gap-4 text-xs text-slate-600">
              <span className="w-40 shrink-0">Company Logo</span>
              <LogoUpload file={logo} onFile={setLogo} />
            </div>
            <Field label="Company Name for Reports" />
            {CONTACT.map(([a, b]) => (
              <div key={a} className="grid grid-cols-2 gap-6">
                <Field label={a} />
                <Field label={b} />
              </div>
            ))}
            <h3 className="pt-2 text-sm font-semibold text-slate-800">
              Other Details
            </h3>
            <div className="grid grid-cols-2 gap-4">
              {OTHER.map((o) => (
                <Field key={o} label={o} />
              ))}
            </div>
          </div>
          <div className={tab === "IT Options" ? "space-y-4" : "hidden"}>
            <div className="flex gap-6">
              <Field label="Tax Year" />
              <Field label="Section" />
            </div>
            <SimpleTable columns={["Item Name", "Value"]} rows={0} />
          </div>
          <div className={tab === "Challan Details" ? "space-y-4" : "hidden"}>
            <label className="flex items-center gap-4 text-xs text-slate-600">
              <span className="w-40 shrink-0">Challan Category</span>
              <select
                aria-label="Challan Category"
                className={inputCls}
                defaultValue=""
              >
                <option value="">Please select a challan category</option>
              </select>
            </label>
            <SimpleTable
              columns={["Details", "Dated", "Amount", "Bank Name"]}
              rows={0}
            />
          </div>
          <SaveButton />
        </ConfigForm>
      </div>
    </>
  );
}
