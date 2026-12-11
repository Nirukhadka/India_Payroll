"use client";

import { useState } from "react";
import {
  InlineForm,
  downloadCsv,
  useParityRecords,
} from "../../_components/payroll-parity-ui";
import {
  Btn,
  DataTable,
  FilterSelect,
  HelpLinks,
  HelpStrip,
  NO_BACKEND,
  PayrollPage,
  empName,
  fmtDate,
  useEmployees,
} from "../ui";

export default function PfKycMappingPage() {
  const { employees } = useEmployees();
  const [kyc, setKyc] = useState("Available");
  const [uan, setUan] = useState("All");
  const [adding, setAdding] = useState(false);
  // KYC documents entered by admin (parityRecords "payroll.pf-kyc", one per employee).
  const { rows, save, remove } = useParityRecords<Record<string, string>>("payroll.pf-kyc");
  const kycOf = (id: string) => rows?.find((r) => r.employeeId === id);
  const list = (employees ?? []).filter(
    (e) =>
      e.isPfMember &&
      (kyc === "Available") === Boolean(kycOf(e._id)) &&
      (uan === "All" || (uan === "UAN Available") === Boolean(e.uan)),
  );
  const cells = (e: (typeof list)[number]) => {
    const d = kycOf(e._id)?.data ?? {};
    return [
      e.employeeIdNumber ?? "",
      empName(e),
      e.pfMemberId ?? "",
      fmtDate(e.joiningDate),
      e.uan ?? "",
      d.docType ?? "",
      d.docNumber ?? "",
      d.name ?? "",
      fmtDate(d.expiry),
      d.ifsc ?? e.ifscCode ?? "",
    ];
  };

  return (
    <PayrollPage tab="admin" title="PF KYC Mapping">
      <HelpStrip>
        <p>
          The <b>PF KYC Mapping</b> page helps you generate the Know Your
          Customer (KYC) text file for multiple employees as part of PF
          statutory compliance. Here, you generate the file that you will need
          to upload to the EPFO website as part of the UAN and KYC report
          stipulated by the PF Board. Once the report is uploaded to the EPFO
          website, the process is completed.
        </p>
        <HelpLinks page="PF KYC Mapping" />
      </HelpStrip>

      <div className="flex flex-wrap items-center gap-2">
        <FilterSelect label="PF KYC Status" value={kyc} options={["Available", "Not Available"]} onChange={setKyc} />
        <FilterSelect label="UAN Status" value={uan} options={["All", "UAN Available", "UAN Not Available"]} onChange={setUan} />
        <div className="ml-auto flex gap-2">
          <Btn onClick={() => setAdding(true)}>Add KYC</Btn>
          <Btn disabled title={NO_BACKEND}>Generate KYC</Btn>
          <Btn
            disabled={list.length === 0}
            onClick={() =>
              downloadCsv("pf-kyc.csv", [
                ["Employee Number", "Employee Name", "PF Number", "PF Join Date", "UAN", "Document Type", "Document Number", "Name", "Expiry Date", "IFSC"],
                ...list.map(cells),
              ])
            }
          >
            Export KYC
          </Btn>
        </div>
      </div>
      {adding && (
        <InlineForm
          employees={(employees ?? []).filter((e) => e.isPfMember)}
          fields={[
            { key: "employeeId", label: "Employee", type: "employee", required: true },
            { key: "docType", label: "Document Type", options: ["Bank", "PAN", "Aadhaar", "Passport", "Driving Licence", "Election Card", "Ration Card", "NPR"], required: true },
            { key: "docNumber", label: "Document Number", required: true },
            { key: "name", label: "Name as per Document", required: true },
            { key: "expiry", label: "Expiry Date", type: "date" },
            { key: "ifsc", label: "IFSC" },
          ]}
          onSubmit={async ({ employeeId, ...data }) => {
            const ok = await save(data, { id: kycOf(employeeId ?? "")?._id, employeeId });
            if (ok) setAdding(false);
          }}
          onCancel={() => setAdding(false)}
        />
      )}

      <DataTable
        loading={employees === undefined}
        cols={["#", "Employee Number", "Employee Name", "PF Number", "PF Join Date", "UAN", "Document Type", "Document Number", "Name", "Expiry Date", "IFSC", "Error", "KYC Link"]}
        rows={list.map((e, i) => {
          const r = kycOf(e._id);
          return [
            i + 1,
            ...cells(e),
            "",
            r ? (
              <button
                key="u"
                type="button"
                className="text-[#3B5BDB] hover:underline"
                onClick={() => confirm("Unlink this KYC document?") && remove(r._id)}
              >
                Unlink
              </button>
            ) : (
              ""
            ),
          ];
        })}
      />
    </PayrollPage>
  );
}
