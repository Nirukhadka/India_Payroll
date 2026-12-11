"use client";

import { useState } from "react";
import { EmptyRows, btnPrimary } from "../../../_hr-kit/hr-kit";
import {
  type Employee,
  downloadCsv,
  empName,
  empNo,
  useParityRecords,
} from "../../../payroll/_components/payroll-parity-ui";
import { EmployeePage, FilterPill, useEmployees } from "../../_components/employee-ui";

const DRIVES = {
  "Aadhaar Card": {
    title: "Aadhaar Details",
    cols: [
      "Employee Name",
      "Employee No",
      "Aadhaar No",
      "Aadhaar Enrollment No",
      "Name as per Aadhaar",
      "Document",
      "Status",
    ],
  },
  "Bank Details": {
    title: "Bank Details",
    cols: [
      "Employee Name",
      "Employee No",
      "Bank Name",
      "Account No",
      "IFSC Code",
      "Name as per Bank",
      "Document",
      "Status",
    ],
  },
  "Vaccination Details": {
    title: "Vaccination Details",
    cols: [
      "Employee Name",
      "Employee No",
      "Vaccination Status",
      "Document",
      "Status",
    ],
  },
} as const;

type Drive = keyof typeof DRIVES;
const STATUSES = ["Pending Initiation", "Pending Employee Action", "To Be Reviewed", "Approved"];

// Known values per drive column (the rest stay blank until employees respond).
const cell = (e: Employee, col: string): string =>
  ({
    "Employee Name": empName(e),
    "Employee No": empNo(e),
    "Bank Name": e.bankName,
    "Account No": e.bankAccountNumber,
    "IFSC Code": e.ifscCode,
    "Name as per Bank": e.bankAccountHolderName,
  })[col] ?? "";

export default function DataDrivePage() {
  const [drive, setDrive] = useState<Drive>("Aadhaar Card");
  const d = DRIVES[drive];
  const { employees } = useEmployees();
  const recs = useParityRecords<{ drive: Drive; status: string }>("employee.admin-ops.data-drive");
  const [status, setStatus] = useState(STATUSES[0] ?? "");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const statusOf = (id: string) =>
    recs.rows?.find((r) => r.employeeId === id && r.data.drive === drive)?.data.status ?? "Pending Initiation";
  const active = (employees ?? []).filter((e) => e.status === "active");
  const count = (s: string) => active.filter((e) => statusOf(e._id) === s).length;
  const rows = active.filter((e) => statusOf(e._id) === status);
  const initiate = async () => {
    for (const id of sel) await recs.save({ drive, status: "Pending Employee Action" }, { employeeId: id });
    setSel(new Set());
  };
  const toggle = (id: string) =>
    setSel((s) => {
      const n = new Set(s);
      if (!n.delete(id)) n.add(id);
      return n;
    });
  return (
    <EmployeePage
      title="Data Drive"
      help={
        <p>
          The <b>Data Drive</b> page aids you in initiating data drives, which
          will help you to collect the Employee&apos;s Aadhaar Card, Bank
          Account, and Covid-19 Vaccination Details of employees. Click the
          respective tabs to initiate data drives and collect details.
        </p>
      }
    >
      <div className="flex gap-4">
        <div className="w-36 shrink-0 space-y-1 pt-8">
          {(Object.keys(DRIVES) as Drive[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setDrive(k);
                setSel(new Set());
              }}
              className={`block w-full px-3 py-1.5 text-left text-xs ${
                drive === k
                  ? "bg-white text-[#394657] border-l-2 border-[#3B5BDB]"
                  : "text-[#3B5BDB]"
              }`}
            >
              {k}
            </button>
          ))}
        </div>
        <div className="flex-1 space-y-3">
          <h2 className="text-sm font-semibold text-[#394657]">{d.title}</h2>
          <div className="grid grid-cols-4 gap-4">
            {STATUSES.map((s) => (
              <div
                key={s}
                className="rounded border border-[#E4E7EC] bg-white py-3 text-center"
              >
                <p className="text-xl font-semibold text-[#1F2D3D]">{count(s)}</p>
                <p className="text-[11px] font-semibold text-[#394657]">{s}</p>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              <FilterPill
                label="Status"
                options={STATUSES}
                value={status}
                onChange={(v) => {
                  setStatus(v);
                  setSel(new Set());
                }}
              />
            </div>
            <button
              type="button"
              className={btnPrimary}
              disabled={rows.length === 0}
              onClick={() =>
                downloadCsv(`${d.title}.csv`, [
                  [...d.cols],
                  ...rows.map((e) => d.cols.map((c) => (c === "Status" ? statusOf(e._id) : cell(e, c)))),
                ])
              }
            >
              Export Excel
            </button>
          </div>
          <div className="rounded border border-[#E4E7EC] bg-white">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[#E8ECF3] text-[#394657]">
                  <th className="px-3 py-2">
                    <input
                      type="checkbox"
                      aria-label="Select all"
                      checked={rows.length > 0 && sel.size === rows.length}
                      onChange={(ev) => setSel(new Set(ev.target.checked ? rows.map((e) => e._id) : []))}
                    />
                  </th>
                  <th className="px-3 py-2 font-medium">#</th>
                  {d.cols.map((c) => (
                    <th key={c} className="px-3 py-2 font-medium">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((e, i) => (
                  <tr key={e._id} className="border-t border-[#E4E7EC]">
                    <td className="px-3 py-2">
                      <input
                        type="checkbox"
                        aria-label={`Select ${empName(e)}`}
                        checked={sel.has(e._id)}
                        onChange={() => toggle(e._id)}
                      />
                    </td>
                    <td className="px-3 py-2">{i + 1}</td>
                    {d.cols.map((c) => (
                      <td key={c} className="px-3 py-2">
                        {c === "Status" ? statusOf(e._id) : cell(e, c)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 && <EmptyRows />}
          </div>
          <div className="flex justify-center">
            <button
              type="button"
              className={btnPrimary}
              disabled={sel.size === 0 || status !== "Pending Initiation"}
              onClick={initiate}
            >
              Initiate Data Drive
            </button>
          </div>
        </div>
      </div>
    </EmployeePage>
  );
}
