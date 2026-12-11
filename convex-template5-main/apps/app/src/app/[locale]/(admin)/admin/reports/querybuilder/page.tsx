"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Doc } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";
import {
  btnOutline,
  btnPrimary,
  card,
  EmptyRows,
  HelpStrip,
  HrPage,
  thRow,
} from "../../_hr-kit/hr-kit";
import { ReportsHeader } from "../reports-header";

type Employee = Doc<"employees">;
type FieldId =
  | "employeeIdNumber"
  | "firstName"
  | "lastName"
  | "email"
  | "phone"
  | "status"
  | "joiningDate"
  | "department"
  | "designation"
  | "bankAccountNumber"
  | "ifscCode"
  | "pan"
  | "uan";
type Operator = "equals" | "not_equals" | "contains";
interface FilterRow {
  id: string;
  field: FieldId;
  operator: Operator;
  value: string;
}

const FIELD_LABELS: Record<FieldId, string> = {
  employeeIdNumber: "Employee No",
  firstName: "First Name",
  lastName: "Last Name",
  email: "Email",
  phone: "Mobile Number",
  status: "Employee Status",
  joiningDate: "Date of Joining",
  department: "Department",
  designation: "Designation",
  bankAccountNumber: "Bank Account Number",
  ifscCode: "IFSC Code",
  pan: "PAN Number",
  uan: "UAN Number",
};

/** greytHR's field categories; only those backed by employee data carry fields. */
const CATEGORY_FIELDS: Record<string, FieldId[]> = {
  "Bank/Payment Details": ["bankAccountNumber", "ifscCode"],
  "Basic Information": [
    "employeeIdNumber",
    "firstName",
    "lastName",
    "email",
    "phone",
    "status",
  ],
  "Employee Identities": ["pan", "uan"],
  "Joining Details": ["joiningDate", "department", "designation"],
};
const CATEGORIES = [
  "Aadhaar Card Details",
  "Assets Allocation",
  "Attendance Access Card Information",
  "Attendance Current Access Card Information",
  "Attendance Cycle",
  "Attendance Exception",
  "Attendance Info",
  "Attendance Manual Swipe",
  "Attendance Override Info",
  "Attendance Snapshot - Payroll Input",
  "Attendance Swipe Info",
  "Bank/Payment Details",
  "Basic Information",
  "Company Policies & Forms",
  "Current Active Passport",
  "Current Active Visa Details",
  "Current Employee Category",
  "Current Leave Balance",
  "Custom empinfo for 1:1",
  "ESS Resignation Details",
  "Employee Asset Info",
  "Employee Category History",
  "Employee Confirmation Workflow",
  "Employee Contact Address",
  "Employee Document",
  "Employee Emergency Address",
  "Employee Identities",
  "Employee Onboarding",
  "Employee Permanent Address",
  "Employee Present Address",
  "Employees Monthly Rent",
  "Event Driven Workflow",
  "Family Details",
  "Feedback",
  "Final Settlement",
  "Goals",
  "Insurance Details",
  "Invoice Details",
  "Joining Details",
  "Kudos",
  "LIC Details",
  "LOP Employees",
  "Latest Salary Revision",
  "Leave Availed Details (Day Wise)",
  "Leave Info",
  "Loan Application Details",
  "Manager Info",
  "Org Tree History",
  "PF Contribution rate during COVID",
  "Passport Details",
  "Payroll-Wise Employee Details",
  "Polls",
  "Previous Employee Category",
  "Qualification Details",
  "Registration Details",
  "Request Hub workflow",
  "Resettlement",
  "Resignation Details",
  "Review",
  "Salary Information",
  "Selected Payroll",
  "Shift Schedule Info",
  "Stop Payment Employees",
  "Task & Checklist",
  "Task Custom Form Data",
  "Vaccination Details",
  "Visa Details",
  "Work Experience",
  "Year Wise Leave Balance",
];

const NAME: FieldId[] = ["employeeIdNumber", "firstName", "lastName"];
/** Report templates greytHR ships in every Query Builder. */
const SYSTEM_REPORTS: { name: string; desc: string; fields: FieldId[] }[] = [
  {
    name: "Bank Details",
    desc: "This report provides Employees Bank related information like Bank Name, Account Number, Account Type, Bank Branch, IFSC Code, Payment Type.",
    fields: [...NAME, "bankAccountNumber", "ifscCode"],
  },
  {
    name: "Emergency Contact Details",
    desc: "This report provides Emergency Contact Number and Name of particular Employee.",
    fields: NAME,
  },
  {
    name: "Employee Basic Information",
    desc: "Fields Included : Employee Name,Number,Joining Date,Email,Gender,Aadhaar Number, Name as per Aadhaar, PAN,PF Number,UAN,Father Name,Date of Birth,Manager Name, Manager No.",
    fields: [...NAME, "joiningDate", "email", "pan", "uan"],
  },
  {
    name: "Employee Contact Address Report",
    desc: "Employee Contact Address Report",
    fields: NAME,
  },
  {
    name: "Employee Current Position/Transition details",
    desc: "Fields Included: Employee Name, Emp No, Joined On, Years in Service, Current Designation, Designation Effective from, Current Department, Department Effective from, Current Location, Location Effective from",
    fields: [...NAME, "joiningDate", "designation", "department"],
  },
  {
    name: "Employee Emergency Address Report",
    desc: "Employee Emergency Address Report",
    fields: NAME,
  },
  {
    name: "Employee Permanent Address Report",
    desc: "Employee Permanent Address Report",
    fields: NAME,
  },
  {
    name: "Employee Present Address Report",
    desc: "Employee Present Address Report",
    fields: NAME,
  },
  {
    name: "Org Tree / Reporting hierarchy",
    desc: "Fields Included : Employee Name, Emp No, Manager Name, Manager Emp No",
    fields: NAME,
  },
  { name: "Tasks Report", desc: "A report on Tasks & Checklist", fields: NAME },
];

const STEPS = ["CHOOSE FIELDS", "SORT ORDER", "FILTER CRITERIA", "RESULTS"];
const box =
  "h-52 w-full overflow-y-auto rounded border border-[#CBD5E0] bg-white text-xs";
const input =
  "rounded border border-[#CBD5E0] bg-white px-2 py-1.5 text-xs outline-none focus:border-[#3B5BDB]";

function value(e: Employee, f: FieldId): string {
  return String(e[f] ?? "");
}

export default function QueryBuilderPage() {
  const { current, workspaces } = useWorkspace();
  const ws = current ?? workspaces[0]?._id;
  const saved = useQuery(
    api.reports.listSavedQueries,
    ws ? { workspaceId: ws } : "skip",
  );
  const employees = useQuery(
    api.employees.list,
    ws ? { workspaceId: ws } : "skip",
  );
  const saveQuery = useMutation(api.reports.saveQueryDefinition);

  const [editing, setEditing] = useState(false);
  const [step, setStep] = useState(0);
  const [category, setCategory] = useState("");
  const [picked, setPicked] = useState<FieldId | null>(null);
  const [outPicked, setOutPicked] = useState<FieldId | null>(null);
  const [output, setOutput] = useState<FieldId[]>([]);
  const [sortBy, setSortBy] = useState<FieldId | "">("");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [filters, setFilters] = useState<FilterRow[]>([]);
  const [saveOpen, setSaveOpen] = useState(false);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  const open = (fields: FieldId[], title = "", atResults = false) => {
    setOutput(fields);
    setName(title);
    setSortBy("");
    setFilters([]);
    setCategory("");
    setStep(atResults ? 3 : 0);
    setEditing(true);
  };

  const available = (CATEGORY_FIELDS[category] ?? []).filter(
    (f) => !output.includes(f),
  );
  const move = (dir: -1 | 1) => {
    if (!outPicked) return;
    const i = output.indexOf(outPicked);
    const j = i + dir;
    if (j < 0 || j >= output.length) return;
    const next = [...output];
    [next[i], next[j]] = [next[j] as FieldId, next[i] as FieldId];
    setOutput(next);
  };

  const rows = (employees ?? [])
    .filter((e) =>
      filters.every((f) => {
        const v = value(e, f.field).toLowerCase();
        const q = f.value.trim().toLowerCase();
        if (!q) return true;
        if (f.operator === "equals") return v === q;
        if (f.operator === "not_equals") return v !== q;
        return v.includes(q);
      }),
    )
    .sort((a, b) => {
      if (!sortBy) return 0;
      const c = value(a, sortBy).localeCompare(value(b, sortBy));
      return sortOrder === "asc" ? c : -c;
    });

  const handleSave = async () => {
    if (!ws || !name.trim() || output.length === 0) return;
    try {
      await saveQuery({
        workspaceId: ws,
        queryName: name.trim(),
        description: desc.trim() || undefined,
        primarySource: "employees",
        selectedFields: output,
        filters: filters
          .filter((f) => f.value.trim())
          .map(({ field, operator, value: v }) => ({
            field,
            operator,
            value: v,
          })),
        sortBy: sortBy || undefined,
        sortOrder,
        isPublic,
      });
      setSaveOpen(false);
      setEditing(false);
      setMsg(`Report "${name.trim()}" saved.`);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Could not save report.");
    }
  };

  const exportCsv = () => {
    const head = output.map((f) => FIELD_LABELS[f]);
    const body = rows.map((e) =>
      output.map((f) => `"${value(e, f).replace(/"/g, '""')}"`).join(","),
    );
    const blob = new Blob([[head.join(","), ...body].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${name.trim() || "query-builder-report"}.csv`;
    a.click();
  };

  return (
    <HrPage header={<ReportsHeader currentPageTitle="Query Builder" />}>
      {!editing ? (
        <>
          <HelpStrip
            explore={
              <>
                Explore the Query Builder page with{" "}
                <span className="text-sky-600">Help-Doc</span> and{" "}
                <span className="text-sky-600">FAQs</span>.
              </>
            }
          >
            <p>
              The <span className="font-semibold">Query Builder</span> enables
              you to create ad-hoc and user-defined reports. It gives you the
              ability to pull out any data stored in the application. This page
              lists all the past reports you have built and saved. The{" "}
              <span className="font-semibold">Create Report</span> wizard will
              help guide you through the process of creating a report. Click
              the report name to generate the report.
            </p>
          </HelpStrip>
          {msg && (
            <div className="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              {msg}
            </div>
          )}
          <p className="pt-4 text-xs text-slate-700">
            You can create unlimited reports containing a variety of columns
            including core employee information, leave, salary, and so on.
          </p>
          <div className="max-w-[900px] space-y-2">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => open([])}
                className={`${btnOutline} inline-flex items-center gap-1`}
              >
                <Plus className="h-3.5 w-3.5" /> Create Report
              </button>
            </div>
            <div className={`${card} divide-y divide-[#E4E7EC]`}>
              {[
                ...SYSTEM_REPORTS.map((r) => ({
                  key: r.name,
                  name: r.name,
                  desc: r.desc,
                  fields: r.fields,
                  isPublic: true,
                })),
                ...(saved ?? []).map((q) => ({
                  key: q._id,
                  name: q.queryName,
                  desc: q.description ?? "",
                  fields: q.selectedFields as FieldId[],
                  isPublic: q.isPublic,
                })),
              ].map((r) => (
                <div key={r.key} className="flex items-start gap-3 px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => open(r.fields, r.name, true)}
                      className="text-[13px] text-sky-600 hover:underline"
                    >
                      {r.name}
                    </button>
                    <p className="mt-0.5 text-[11px] italic text-slate-600">
                      {r.desc}
                    </p>
                  </div>
                  <span
                    className={`mt-1 rounded px-1.5 py-0.5 text-[10px] font-semibold text-white ${r.isPublic ? "bg-[#2F7FA5]" : "bg-slate-500"}`}
                  >
                    {r.isPublic ? "Public" : "Private"}
                  </span>
                  <button
                    type="button"
                    disabled
                    title="Delete is not available"
                    aria-label={`Delete ${r.name}`}
                    className="mt-1 text-slate-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        <>
          <HelpStrip
            explore={
              <>
                Learn more about the process by watching the video{" "}
                <span className="text-sky-600">here</span>.
              </>
            }
          >
            <p>
              The <span className="italic">Create Custom Report</span> wizard
              guides you through the process of creating/modifying a Query
              Builder report. In the first step,{" "}
              <span className="font-semibold">Choose Fields</span>, you can
              select all the fields that are part of the report. Then in the{" "}
              <span className="font-semibold">Sort Order</span> step, you can
              specify the sort order for the report. In the{" "}
              <span className="font-semibold">Filter Criteria</span> step, you
              can specify the criteria for picking up the employee who will
              appear in the report. The{" "}
              <span className="font-semibold">Results</span> step will generate
              the report and display the results. You can export the data into
              an Excel file from here.
            </p>
            <p>
              If you <span className="font-semibold">Save</span> the query, the
              Report will appear on the Query Builder list page, and you can
              regenerate this report anytime again.
            </p>
          </HelpStrip>

          {/* Stepper */}
          <div className="relative mx-4 flex justify-between pt-4">
            <div className="absolute left-0 right-0 top-[22px] h-px bg-[#CBD5E0]" />
            {STEPS.map((s, i) => (
              <button
                key={s}
                type="button"
                onClick={() => setStep(i)}
                className="relative flex w-40 flex-col items-center gap-1.5"
              >
                <span
                  className={`h-3 w-3 rounded-full border ${i <= step ? "border-emerald-500 bg-emerald-500" : "border-[#CBD5E0] bg-white"}`}
                />
                <span
                  className={`text-[10px] ${i === step ? "text-[#3B5BDB]" : "text-slate-500"}`}
                >
                  {s}
                </span>
              </button>
            ))}
          </div>

          <div className="min-h-64">
            {step === 0 && (
              <div className="grid max-w-[900px] grid-cols-[1fr_auto_1fr] gap-4">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-700">
                    Available Fields
                  </p>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    aria-label="Select Category"
                    className={`${input} w-full`}
                  >
                    <option value="">Select Category</option>
                    {CATEGORIES.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                  <div className={box}>
                    {available.map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setPicked(f)}
                        onDoubleClick={() => setOutput([...output, f])}
                        className={`block w-full px-2 py-1 text-left ${picked === f ? "bg-[#EEF2FF] text-[#3B5BDB]" : "hover:bg-slate-50"}`}
                      >
                        {FIELD_LABELS[f]}
                      </button>
                    ))}
                    {category && available.length === 0 && (
                      <p className="p-2 text-slate-400">No fields available</p>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-center justify-center gap-1.5 pt-6">
                  {[
                    {
                      icon: ArrowRight,
                      label: "Add field",
                      run: () => {
                        if (picked && available.includes(picked))
                          setOutput([...output, picked]);
                      },
                    },
                    {
                      icon: ArrowLeft,
                      label: "Remove field",
                      run: () =>
                        setOutput(output.filter((f) => f !== outPicked)),
                    },
                    { icon: ArrowUp, label: "Move up", run: () => move(-1) },
                    { icon: ArrowDown, label: "Move down", run: () => move(1) },
                  ].map(({ icon: Icon, label, run }) => (
                    <button
                      key={label}
                      type="button"
                      aria-label={label}
                      onClick={run}
                      className="rounded-full bg-slate-600 p-0.5 text-white hover:bg-slate-800"
                    >
                      <Icon className="h-3 w-3" />
                    </button>
                  ))}
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-700">
                    Output Fields
                  </p>
                  <div className={`${box} h-[236px]`}>
                    {output.map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setOutPicked(f)}
                        className={`block w-full px-2 py-1 text-left ${outPicked === f ? "bg-[#EEF2FF] text-[#3B5BDB]" : "hover:bg-slate-50"}`}
                      >
                        {FIELD_LABELS[f]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="flex max-w-xl items-center gap-3 text-xs">
                <span className="w-20 text-right text-slate-600">Sort By</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as FieldId | "")}
                  aria-label="Sort By"
                  className={`${input} w-56`}
                >
                  <option value="">None</option>
                  {output.map((f) => (
                    <option key={f} value={f}>
                      {FIELD_LABELS[f]}
                    </option>
                  ))}
                </select>
                <select
                  value={sortOrder}
                  onChange={(e) =>
                    setSortOrder(e.target.value as "asc" | "desc")
                  }
                  aria-label="Sort Order"
                  className={input}
                >
                  <option value="asc">Ascending</option>
                  <option value="desc">Descending</option>
                </select>
              </div>
            )}

            {step === 2 && (
              <div className="max-w-3xl space-y-2 text-xs">
                {filters.map((f) => (
                  <div key={f.id} className="flex items-center gap-2">
                    <select
                      value={f.field}
                      aria-label="Filter field"
                      onChange={(e) =>
                        setFilters(
                          filters.map((x) =>
                            x.id === f.id
                              ? { ...x, field: e.target.value as FieldId }
                              : x,
                          ),
                        )
                      }
                      className={`${input} w-48`}
                    >
                      {(Object.keys(FIELD_LABELS) as FieldId[]).map((k) => (
                        <option key={k} value={k}>
                          {FIELD_LABELS[k]}
                        </option>
                      ))}
                    </select>
                    <select
                      value={f.operator}
                      aria-label="Operator"
                      onChange={(e) =>
                        setFilters(
                          filters.map((x) =>
                            x.id === f.id
                              ? { ...x, operator: e.target.value as Operator }
                              : x,
                          ),
                        )
                      }
                      className={input}
                    >
                      <option value="equals">Equals</option>
                      <option value="not_equals">Not Equals</option>
                      <option value="contains">Contains</option>
                    </select>
                    <input
                      value={f.value}
                      aria-label="Value"
                      onChange={(e) =>
                        setFilters(
                          filters.map((x) =>
                            x.id === f.id ? { ...x, value: e.target.value } : x,
                          ),
                        )
                      }
                      className={`${input} w-48`}
                    />
                    <button
                      type="button"
                      aria-label="Remove criteria"
                      onClick={() =>
                        setFilters(filters.filter((x) => x.id !== f.id))
                      }
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setFilters([
                      ...filters,
                      {
                        id: crypto.randomUUID(),
                        field: "department",
                        operator: "equals",
                        value: "",
                      },
                    ])
                  }
                  className={btnOutline}
                >
                  Add Criteria
                </button>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-2">
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={rows.length === 0 || output.length === 0}
                    onClick={exportCsv}
                    className={btnOutline}
                  >
                    Export to Excel
                  </button>
                </div>
                <div className={`${card} overflow-x-auto`}>
                  {output.length === 0 || rows.length === 0 ? (
                    <EmptyRows title="No records to view" />
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead className={thRow}>
                        <tr>
                          {output.map((f) => (
                            <th key={f} className="whitespace-nowrap px-3 py-2">
                              {FIELD_LABELS[f]}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E4E7EC]">
                        {rows.map((e) => (
                          <tr key={e._id}>
                            {output.map((f) => (
                              <td
                                key={f}
                                className="whitespace-nowrap px-3 py-1.5"
                              >
                                {value(e, f) || "-"}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-2 border-t border-[#CBD5E0] bg-[#EEF0F4] px-3 py-2">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep(step - 1)}
              className={btnOutline}
            >
              ← Previous
            </button>
            <button
              type="button"
              disabled={step === 3}
              onClick={() => setStep(step + 1)}
              className={btnOutline}
            >
              Next →
            </button>
            <button
              type="button"
              disabled={output.length === 0}
              onClick={() => setSaveOpen(true)}
              className={btnOutline}
            >
              Save Report
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className={btnOutline}
            >
              Close
            </button>
          </div>

          {saveOpen && (
            <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 pt-32">
              <div className="w-full max-w-md rounded bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-[#E4E7EC] px-4 py-3">
                  <h3 className="text-sm font-semibold text-slate-700">
                    Save Report
                  </h3>
                  <button
                    type="button"
                    aria-label="Close"
                    onClick={() => setSaveOpen(false)}
                    className="text-slate-400 hover:text-slate-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="space-y-3 px-4 py-4 text-xs">
                  <label className="flex flex-col gap-1">
                    Report Name
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className={input}
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    Description
                    <textarea
                      value={desc}
                      onChange={(e) => setDesc(e.target.value)}
                      className={input}
                    />
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={isPublic}
                      onChange={(e) => setIsPublic(e.target.checked)}
                    />
                    Public
                  </label>
                </div>
                <div className="flex justify-end gap-2 border-t border-[#E4E7EC] px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setSaveOpen(false)}
                    className={btnOutline}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!name.trim()}
                    onClick={handleSave}
                    className={btnPrimary}
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </HrPage>
  );
}
