"use client";

import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { Settings } from "lucide-react";
import { useMemo, useState } from "react";
import { useParityConfig } from "../../_components/payroll-parity-ui";
import {
  Btn,
  DataTable,
  FilterSelect,
  HelpLinks,
  HelpStrip,
  NO_BACKEND,
  PayrollPage,
  currentFy,
  empName,
  fmtDate,
  useEmployees,
} from "../ui";

const STATUS_LABEL: Record<string, string> = {
  draft: "Draft",
  submitted: "Pending Approval",
  approved: "Approved",
  rejected: "Rejected",
};

export default function EmployeeItDeclarationPage() {
  const { ws, employees } = useEmployees();
  const [tab, setTab] = useState<"release" | "consider">("release");
  const [employee, setEmployee] = useState("All");
  const [dept, setDept] = useState("All");
  const [declStatus, setDeclStatus] = useState("All");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const decls = useQuery(
    api.declarations.listDeclarations,
    ws ? { workspaceId: ws, financialYear: currentFy() } : "skip",
  );
  const review = useMutation(api.declarations.reviewDeclaration);
  // Release / Lock status per FY (config "payroll.it-declaration.<fy>": employeeId -> status).
  const access = useParityConfig<Record<string, "Released" | "Locked">>(
    `payroll.it-declaration.${currentFy()}`,
    {},
  );
  const setAccess = async (ids: string[], status: "Released" | "Locked") => {
    const next = { ...access.value };
    for (const id of ids) next[id] = status;
    await access.save(next, `${status} ${ids.length} employee(s)`);
    setSelected(new Set());
  };

  const declByEmp = useMemo(
    () => new Map((decls ?? []).map((d) => [d.employeeId as string, d])),
    [decls],
  );
  const depts = useMemo(
    () => [
      "All",
      ...new Set((employees ?? []).map((e) => e.department).filter(Boolean) as string[]),
    ],
    [employees],
  );

  const list = (employees ?? []).filter((e) => {
    const d = declByEmp.get(e._id);
    return (
      (employee === "All" || (employee === "Current" ? e.status === "active" : e.status !== "active")) &&
      (dept === "All" || e.department === dept) &&
      (declStatus === "All" ||
        (declStatus === "Not Declared" ? !d : STATUS_LABEL[d?.status ?? ""] === declStatus))
    );
  });

  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });

  const doReview = async (id: Id<"taxDeclarations">, status: "approved" | "rejected") => {
    if (!ws) return;
    await review({ workspaceId: ws, declarationId: id, status });
  };

  return (
    <PayrollPage tab="admin" title="Employee IT Declaration">
      <HelpStrip>
        <p>
          On the <b>Employee IT Declaration</b> page, you can release and lock
          the IT Declaration of employees under the <b>Release / Lock</b>{" "}
          section. Use the <b>Status</b>, <b>Employee</b>,{" "}
          <b>Employee Filter</b>, <b>Declaration Status</b>, and{" "}
          <b>Join Date</b> drop-downs to search for employee(s) in the
          displayed list. View the IT Declarations that employees have already
          declared and the ones that are pending approval under the{" "}
          <b>Consider Declarations</b> section.
        </p>
        <HelpLinks page="Employee IT Declaration" />
      </HelpStrip>

      <div className="flex gap-4 border-b border-[#E4E7EC] text-xs">
        {(
          [
            ["release", "Release / Lock"],
            ["consider", "Consider Declarations"],
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`-mb-px border-b-2 px-1 pb-2 ${
              tab === k
                ? "border-[#3B5BDB] font-medium text-[#1F2937]"
                : "border-transparent text-[#3B5BDB]"
            }`}
          >
            {l}
          </button>
        ))}
      </div>

      {tab === "release" ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <FilterSelect label="Employee" value={employee} options={["All", "Current", "Resigned"]} onChange={setEmployee} />
            <FilterSelect label="Employee Filter" value={dept} options={depts} onChange={setDept} />
            <FilterSelect
              label="Declaration Status"
              value={declStatus}
              options={["All", "Not Declared", ...Object.values(STATUS_LABEL)]}
              onChange={setDeclStatus}
            />
            <div className="ml-auto">
              <Btn disabled title={NO_BACKEND}>
                <Settings className="mr-1 inline h-3 w-3" />
                Release Options
              </Btn>
            </div>
          </div>
          <DataTable
            loading={employees === undefined}
            cols={[
              <input
                key="all"
                type="checkbox"
                aria-label="Select all"
                checked={list.length > 0 && selected.size === list.length}
                onChange={(e) =>
                  setSelected(e.target.checked ? new Set(list.map((x) => x._id)) : new Set())
                }
              />,
              "Employee No",
              "Name",
              "Join Date",
              "Declaration Status",
              "Release / Lock",
              "Last Modified Date",
            ]}
            rows={list.map((e) => {
              const d = declByEmp.get(e._id);
              return [
                <input
                  key="c"
                  type="checkbox"
                  aria-label={`Select ${empName(e)}`}
                  checked={selected.has(e._id)}
                  onChange={() => toggle(e._id)}
                />,
                e.employeeIdNumber ?? "",
                empName(e),
                fmtDate(e.joiningDate),
                d ? STATUS_LABEL[d.status] : "Not Declared",
                access.value[e._id] ?? "Locked",
                d ? fmtDate(d.updatedAt) : "",
              ];
            })}
            footer={<span>Selected Items: {selected.size}</span>}
          />
          <div className="flex justify-center gap-2">
            <Btn disabled title={NO_BACKEND}>
              Send Reminder
            </Btn>
            <Btn disabled={selected.size === 0} onClick={() => setAccess([...selected], "Locked")}>
              Lock Selected
            </Btn>
            <Btn
              disabled={list.length === 0}
              onClick={() => setAccess(list.map((e) => e._id), "Locked")}
            >
              Lock All
            </Btn>
            <Btn disabled={selected.size === 0} onClick={() => setAccess([...selected], "Released")}>
              Release Selected
            </Btn>
            <Btn
              primary
              disabled={list.length === 0}
              onClick={() => setAccess(list.map((e) => e._id), "Released")}
            >
              Release All
            </Btn>
          </div>
        </>
      ) : (
        <DataTable
          loading={decls === undefined}
          cols={["Employee", "Department", "Financial Year", "Regime", "Status", "Submitted On", "Action"]}
          rows={(decls ?? [])
            .filter((d) => d.status !== "draft")
            .map((d) => [
              d.employeeName,
              d.department,
              d.financialYear,
              d.regime === "new" ? "New Regime" : "Old Regime",
              STATUS_LABEL[d.status],
              fmtDate(d.submittedAt),
              d.status === "submitted" ? (
                <span key="a" className="flex gap-2">
                  <button type="button" className="text-[#3B5BDB] hover:underline" onClick={() => doReview(d._id, "approved")}>
                    Consider
                  </button>
                  <button type="button" className="text-[#E5484D] hover:underline" onClick={() => doReview(d._id, "rejected")}>
                    Reject
                  </button>
                </span>
              ) : (
                ""
              ),
            ])}
        />
      )}
    </PayrollPage>
  );
}
