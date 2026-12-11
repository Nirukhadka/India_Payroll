"use client";

import { useState } from "react";
import {
  DataTable,
  empName,
  empNo,
  useParityConfig,
} from "../../../payroll/_components/payroll-parity-ui";
import {
  EmployeePage,
  FilterPill,
  useEmployees,
} from "../../_components/employee-ui";

const PAN = "Permanent Account Number";
const BANK = "Bank Details For Identification";

export default function IdentityVerificationPage() {
  const { employees } = useEmployees();
  const [docType, setDocType] = useState("All");
  const { value: verified, save } = useParityConfig<Record<string, boolean>>(
    "employee.admin-ops.identity-verification",
    {},
  );

  const rows = (employees ?? [])
    .flatMap((e) => [
      ...(e.pan
        ? [{ key: `${e._id}-pan`, e, type: PAN, no: e.pan, name: "", ifsc: "" }]
        : []),
      ...(e.bankAccountNumber
        ? [
            {
              key: `${e._id}-bank`,
              e,
              type: BANK,
              no: e.bankAccountNumber,
              name: e.bankAccountHolderName ?? "",
              ifsc: e.ifscCode ?? "",
            },
          ]
        : []),
    ])
    .filter((r) => docType === "All" || r.type === docType);

  return (
    <EmployeePage
      title="Identity Verification"
      help={
        <>
          <p>
            The <b>Identity Verification</b> page is used to verify if all
            employees have submitted their identity documents and whether the
            verification for these documents has been completed. If an employee
            has given multiple identity documents, then multiple rows are
            displayed for that employee with each row indicating.
          </p>
          <p>
            <b>Note:</b> You can add and verify the identity documents on the{" "}
            <b>Employee Profile</b> page and view the verification status here.
            These documents are also required for the <b>PF KYC</b> process.
          </p>
        </>
      }
    >
      <div className="flex gap-2">
        <FilterPill label="Personal Details" options={["All"]} />
        <FilterPill
          label="Document Type"
          options={["All", PAN, BANK]}
          value={docType}
          onChange={setDocType}
        />
        <FilterPill label="Employee" options={["All"]} />
        <FilterPill label="Employee Filter" options={["All"]} />
      </div>
      <DataTable
        columns={[
          "#",
          "Employee No",
          "Employee Name",
          "Document Type",
          "Document No",
          "Name in Document",
          "Expiry Date",
          "IFSC",
          "Verified",
        ]}
        total={rows.length}
      >
        {rows.map((r, i) => (
          <tr key={r.key}>
            <td className="px-3 py-2">{i + 1}.</td>
            <td className="px-3 py-2">{empNo(r.e)}</td>
            <td className="px-3 py-2">{empName(r.e)}</td>
            <td className="px-3 py-2">{r.type}</td>
            <td className="px-3 py-2">{r.no}</td>
            <td className="px-3 py-2">{r.name}</td>
            <td className="px-3 py-2" />
            <td className="px-3 py-2">{r.ifsc}</td>
            <td className="px-3 py-2">
              <input
                type="checkbox"
                aria-label="Verified"
                checked={!!verified[r.key]}
                onChange={(ev) =>
                  save({ ...verified, [r.key]: ev.target.checked })
                }
              />
            </td>
          </tr>
        ))}
      </DataTable>
    </EmployeePage>
  );
}
