"use client";

import { useState } from "react";
import { useParityConfig } from "../../_components/payroll-parity-ui";
import {
  Btn,
  DataTable,
  FilterSelect,
  HelpStrip,
  NO_BACKEND,
  PayrollPage,
  empName,
  fmtDate,
  useEmployees,
} from "../ui";

type PanInfo = { verified: string; aadhaarLinked: string; status: string; updatedAt: number };

// Admin-entered PAN status / Aadhaar-link values (config "payroll.pan-status"); no external verification.
export default function PanStatusPage() {
  const { employees } = useEmployees();
  const cfg = useParityConfig<Record<string, PanInfo>>("payroll.pan-status", {});
  const [edits, setEdits] = useState<Record<string, PanInfo>>({});
  const info = (id: string) => edits[id] ?? cfg.value[id];
  const set = (id: string, k: "verified" | "aadhaarLinked" | "status", val: string) =>
    setEdits({
      ...edits,
      [id]: { verified: "", aadhaarLinked: "", status: "", ...info(id), [k]: val, updatedAt: Date.now() },
    });
  const sel = (id: string, k: "verified" | "aadhaarLinked" | "status", opts: string[]) => (
    <select
      value={info(id)?.[k] ?? ""}
      onChange={(e) => set(id, k, e.target.value)}
      className="rounded border border-[#CBD5E0] bg-white px-1 py-0.5 text-xs"
    >
      <option value="">---</option>
      {opts.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  );
  const [panStatus, setPanStatus] = useState("All");
  const [empStatus, setEmpStatus] = useState("Current Employees");

  const list = (employees ?? []).filter(
    (e) =>
      (empStatus === "All Employees" ||
        (empStatus === "Current Employees") === (e.status === "active")) &&
      (panStatus === "All" || (panStatus === "PAN Available") === Boolean(e.pan)),
  );

  const exportCsv = () => {
    const lines = [
      ["Employee No", "Name", "Join Date", "PAN NO"],
      ...list.map((e) => [e.employeeIdNumber ?? "", empName(e), e.joiningDate ?? "", e.pan ?? ""]),
    ].map((r) => r.map((c) => `"${c}"`).join(","));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    a.download = "pan-status.csv";
    a.click();
  };

  return (
    <PayrollPage tab="admin" title="PAN Status">
      <HelpStrip>
        <p>
          This page enables you to update an employee&apos;s <b>PAN status</b>{" "}
          and <b>PAN-Aadhaar link status</b>. Verifying the PAN-Aadhaar link
          status is essential for accurate income tax computation and the
          filing of Form 138 (Form 24Q) by the Organization.
        </p>
        <p>
          To add or update the PAN, please navigate to the Employee Identities
          under the Employee Profile menu.
        </p>
        <p>
          For employees with PAN status as <b>Inoperative</b>, TDS would be
          deducted at a higher than normal rate applicable.
        </p>
      </HelpStrip>

      <div className="flex flex-wrap items-center gap-2">
        <FilterSelect label="PAN Status" value={panStatus} options={["All", "PAN Available", "PAN Not Available"]} onChange={setPanStatus} />
        <FilterSelect
          label="Employee Status"
          value={empStatus}
          options={["Current Employees", "Resigned Employees", "All Employees"]}
          onChange={setEmpStatus}
        />
        <div className="ml-auto flex gap-2">
          <Btn disabled title={NO_BACKEND}>Verify PAN Aadhaar Link Status</Btn>
          <Btn onClick={exportCsv} disabled={list.length === 0}>Export To Excel</Btn>
          <Btn
            primary
            disabled={Object.keys(edits).length === 0}
            onClick={async () => {
              await cfg.save({ ...cfg.value, ...edits });
              setEdits({});
            }}
          >
            Save
          </Btn>
        </div>
      </div>

      <DataTable
        loading={employees === undefined}
        cols={["#", "Employee No", "Name", "Join Date", "PAN NO", "PAN Verified", "PAN linked with Aadhaar", "PAN Status", "Last Updated"]}
        rows={list.map((e, i) => [
          `${i + 1}.`,
          e.employeeIdNumber ?? "",
          empName(e),
          fmtDate(e.joiningDate),
          e.pan ?? "",
          sel(e._id, "verified", ["Yes", "No"]),
          sel(e._id, "aadhaarLinked", ["Yes", "No"]),
          sel(e._id, "status", ["Operative", "Inoperative"]),
          info(e._id)?.updatedAt ? fmtDate(info(e._id)?.updatedAt) : "",
        ])}
      />
    </PayrollPage>
  );
}
