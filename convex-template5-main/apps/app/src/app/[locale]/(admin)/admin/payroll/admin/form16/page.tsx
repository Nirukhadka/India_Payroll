"use client";

import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { Check, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  Btn,
  Card,
  FilterSelect,
  HelpStrip,
  PayrollPage,
  currentFy,
  fmtDate,
  fyOptions,
  useWs,
} from "../ui";

// Form 16 configuration flags (greytHR defaults; no backend settings table yet).
const PART_B: [string, boolean][] = [
  ["Show with Previous employment", false],
  ["Show with Form 12 B(A)", true],
  ["Show Annexure B", false],
  ["Suppress Zero Tax", false],
  ["Suppress Zero Exemptions", true],
  ["Enable GreytHR Part B Verification Form", true],
];
const GENERATION: [string, boolean][] = [
  ["Show Form 16 Cover Page", false],
  ["Merge Part A and Part B", true],
  ["Use Default appearance for the Digital Signature", true],
  ["Whether Form 16 should be Digitally signed", true],
];

function Flag({ label, on }: { label: string; on: boolean }) {
  return (
    <li className="flex items-center gap-1.5">
      {on ? (
        <Check className="h-3 w-3 text-emerald-600" />
      ) : (
        <X className="h-3 w-3 text-slate-500" />
      )}
      {label}
    </li>
  );
}

function Field({ label, value }: { label: string; value?: string }) {
  return (
    <p className={value ? "" : "font-medium text-[#E5484D]"}>
      {label}: <span className="font-normal">{value || "?"}</span>
    </p>
  );
}

export default function Form16Page() {
  const ws = useWs();
  const [fy, setFy] = useState(currentFy());
  const company = useQuery(
    api.systemSettings.getCompanySettings,
    ws ? { workspaceId: ws } : "skip",
  );
  const rp = useQuery(
    api.compliance.getWorkspaceCompliance,
    ws ? { workspaceId: ws } : "skip",
  );
  const today = fmtDate(Date.now()).replace(/ /g, "-");
  const h = "mb-2 text-[13px] font-semibold text-[#E5484D]";

  return (
    <PayrollPage tab="admin" title="Form16">
      <HelpStrip>
        <p>
          The <b>Form 16</b> page enables you to easily generate the Form 16
          statutory document and plan its activities in a phased manner. To do
          so, you need to set certain required values before you proceed with
          your first Form 16 generation.
        </p>
        <p>
          Explore the Form 16 page with{" "}
          <span className="text-[#3B5BDB]">Help-Doc</span>,{" "}
          <span className="text-[#3B5BDB]">How-to Videos</span> and{" "}
          <span className="text-[#3B5BDB]">FAQs</span>.
        </p>
      </HelpStrip>

      <div className="flex justify-end">
        <FilterSelect
          label="Financial Year"
          value={fy}
          options={fyOptions()}
          onChange={setFy}
        />
      </div>

      <Card className="space-y-4 bg-[#FFF8F1] p-5 text-xs leading-relaxed">
        <h2 className="text-sm font-semibold text-[#1F2937]">
          Know about your Form 16!
        </h2>
        <p>
          Form 16 includes Part A that is downloaded from the TRACES site and
          Part B that will be generated here. These forms can be signed by an
          authorized person and published to the respective employees. They
          can also be digitally signed.
        </p>
        <p>
          The current settings for Form 16 generation are shown below. Please
          verify if they are correct before you generate the Form 16
          documents. If there are any missing values or if any setting is
          incorrect, you can update the settings from the Form 16 Settings
          page.
        </p>

        <div className="rounded bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#1F2937]">
              CURRENT SETTINGS
            </h3>
            <span className="text-[11px] text-[#E5484D]">
              Options marked in RED are mandatory to proceed.
            </span>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            <div className="space-y-1">
              <h4 className={h}>Responsible Person&apos;s Details</h4>
              <Field label="Name" value={rp?.responsiblePersonName} />
              <Field label="Designation" value={rp?.responsiblePersonDesignation} />
              <Field label="Father's Name" />
              <Field label="Location" value={rp?.responsiblePersonAddress} />
              <p>Signing Date: {today}</p>
            </div>
            <div className="space-y-1">
              <h4 className="mb-2 text-[13px] font-semibold text-[#5A6A7C]">
                Form 16 Details
              </h4>
              <p>Generated Date: {today}</p>
              <Field label="TDS Circle Address" />
              <h4 className="mb-2 mt-4 text-[13px] font-semibold text-[#5A6A7C]">
                Part B Configuration
              </h4>
              <ul className="space-y-1">
                {PART_B.map(([l, on]) => (
                  <Flag key={l} label={l} on={on} />
                ))}
              </ul>
            </div>
            <div className="space-y-1">
              <h4 className="mb-2 text-[13px] font-semibold text-[#5A6A7C]">
                Form 16 Generation
              </h4>
              <ul className="space-y-1">
                {GENERATION.map(([l, on]) => (
                  <Flag key={l} label={l} on={on} />
                ))}
              </ul>
              <h4 className="mb-2 mt-4 text-[13px] font-semibold text-[#5A6A7C]">
                Company Details
              </h4>
              <p>Company Name: {company?.companyName ?? ""}</p>
              <p>Company Address: {company?.companyAddress ?? ""}</p>
              <p>PAN: {rp?.employerPan || company?.panNo || ""}</p>
              <p>TAN: {rp?.tan || company?.tanNo || ""}</p>
            </div>
          </div>
        </div>

        <div className="flex justify-center gap-3">
          <Link
            href="/admin/system-settings/income-tax/preferences"
            className="rounded border border-[#3B5BDB] bg-white px-3 py-1.5 text-xs font-medium text-[#3B5BDB]"
          >
            Change Settings
          </Link>
          <Btn
            primary
            disabled
            title="Fill the mandatory Responsible Person details to proceed"
          >
            OK Proceed
          </Btn>
        </div>
      </Card>
    </PayrollPage>
  );
}
