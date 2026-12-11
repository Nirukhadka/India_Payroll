"use client";

import { ChevronRight, Folder, FolderOpen } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { downloadCsv, useParityConfig } from "../../_components/payroll-parity-ui";
import { Btn, Card, HelpStrip, NO_BACKEND, PayrollPage } from "../../admin/ui";
import { type PayComponent, usePayComponents } from "../components";

type Props = { flags: string[]; remarks: string };

const FLAGS = [
  "Allow this component to be manually overridden",
  "Carry forward values to next month",
  "Show this component in user interface",
  "Add this as a Bank Transfer Type",
  "This component is a reimbursement item",
  "Its one time payment",
  "Salary master component",
  "Data entry component",
  "Non prorated item",
];

function Node({
  c,
  depth,
  sel,
  onSel,
}: {
  c: PayComponent;
  depth: number;
  sel?: string;
  onSel: (c: PayComponent) => void;
}) {
  const [open, setOpen] = useState(depth === 0 && c.name === "NET PAY");
  return (
    <li>
      <button
        type="button"
        onClick={() => {
          onSel(c);
          setOpen(!open);
        }}
        style={{ paddingLeft: depth * 14 + 4 }}
        className={`flex w-full items-center gap-1 py-1 text-left text-[11px] ${
          sel === c.name ? "bg-[#3B9BDB] text-white" : "hover:bg-slate-50"
        }`}
      >
        <ChevronRight className={`h-3 w-3 ${c.children?.length ? "" : "invisible"} ${open ? "rotate-90" : ""}`} />
        {open ? <FolderOpen className="h-3 w-3" /> : <Folder className="h-3 w-3" />}
        {c.name}
      </button>
      {open && c.children && (
        <ul>
          {c.children.map((k) => (
            <Node key={k.name} c={k} depth={depth + 1} sel={sel} onSel={onSel} />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function PayrollRepositoryPage() {
  const data = usePayComponents();
  const [sel, setSel] = useState<PayComponent>();
  const [tab, setTab] = useState("General Properties");
  const cur = sel ?? data?.tree[0];
  const all = (cs: PayComponent[]): PayComponent[] => cs.flatMap((c) => [c, ...all(c.children ?? [])]);
  const flat = data ? all(data.tree) : [];
  // Per-component property overrides (config "payroll.setup.repository").
  const saved = useParityConfig<Record<string, Props>>("payroll.setup.repository", {});
  const [edits, setEdits] = useState<Record<string, Props>>({});
  const props = cur ? (edits[cur.name] ?? saved.value[cur.name] ?? { flags: [FLAGS[2] as string], remarks: "" }) : undefined;
  const edit = (p: Props) => cur && setEdits({ ...edits, [cur.name]: p });

  return (
    <PayrollPage tab="setup" title="Payroll Repository">
      <HelpStrip>
        <p>
          The <b>Payroll Repository</b> page enables you to configure various
          calculations using existing components. You can also decide whether
          the required components must be displayed on the UI or not, its
          related Income Tax if any, set the ACTUAL_PT formula if required,
          and enter suitable remarks. The changes made here reflect on the{" "}
          <b>Salary</b> page.
        </p>
        <p>
          Select or search for the <b>Component</b> to modify its properties,
          such as General Properties and Agent Info. Click <b>Add Parent</b>{" "}
          or <b>Add Child</b> to add a parent or child component to an
          existing component. Click <b>Update</b> to confirm your changes.
        </p>
      </HelpStrip>

      <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
        <div className="space-y-2">
          <label className="block space-y-1 text-[11px] text-[#5A6A7C]">
            <span>Search Component</span>
            <select
              className="w-full rounded border border-[#CBD5E0] bg-white px-2 py-1 text-xs"
              value={cur?.name ?? ""}
              onChange={(e) => setSel(flat.find((c) => c.name === e.target.value))}
            >
              {flat.map((c) => (
                <option key={c.name}>{c.name}</option>
              ))}
            </select>
          </label>
          <Card className="min-h-[50vh] p-1">
            {data === undefined ? (
              <p className="py-10 text-center text-xs text-[#8A94A6]">Loading...</p>
            ) : (
              <ul>
                {data.tree.map((c) => (
                  <Node key={c.name} c={c} depth={0} sel={cur?.name} onSel={setSel} />
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap justify-end gap-2">
            <Btn disabled title={NO_BACKEND}>Add Child</Btn>
            <Btn disabled title={NO_BACKEND}>Delete</Btn>
            <Link
              href="/admin/payroll/setup/sort-order"
              className="rounded border border-[#3B5BDB] bg-white px-3 py-1.5 text-xs font-medium text-[#3B5BDB]"
            >
              Arrange Components
            </Link>
            <Btn
              disabled={Object.keys(edits).length === 0}
              onClick={async () => {
                await saved.save({ ...saved.value, ...edits });
                setEdits({});
              }}
            >
              Update
            </Btn>
            <Btn
              disabled={flat.length === 0}
              onClick={() =>
                downloadCsv("payroll-repository.csv", [
                  ["Component", "Type", "Properties", "Remarks"],
                  ...flat.map((c) => {
                    const p = saved.value[c.name];
                    return [c.name, c.type ?? "", (p?.flags ?? [FLAGS[2] as string]).join("; "), p?.remarks ?? ""];
                  }),
                ])
              }
            >
              Export Repository
            </Btn>
            <Btn disabled title={NO_BACKEND}>Take a Snapshot</Btn>
          </div>

          {cur && (
            <Card>
              <div className="flex gap-4 border-b border-[#E4E7EC] px-3 pt-2 text-xs">
                {["General Properties", "Agent Info", "Tax Properties", "Remarks"].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTab(t)}
                    className={`-mb-px border-b-2 pb-2 ${tab === t ? "border-[#3B5BDB] text-[#1F2937]" : "border-transparent text-[#3B5BDB]"}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              {tab === "General Properties" ? (
                <div className="space-y-3 p-4 text-xs">
                  <label className="flex items-center gap-3">
                    <span className="w-24 text-[#5A6A7C]">Name</span>
                    <input className="w-64 rounded border border-[#CBD5E0] px-2 py-1" value={cur.name.replace(/ /g, "_")} readOnly />
                  </label>
                  <label className="flex items-center gap-3">
                    <span className="w-24 text-[#5A6A7C]">Description</span>
                    <input className="w-64 rounded border border-[#CBD5E0] px-2 py-1" value={cur.name} readOnly />
                  </label>
                  <div className="flex items-center gap-3">
                    <span className="w-24 text-[#5A6A7C]">Salary type</span>
                    {(["Income", "Deduction", "Others"] as const).map((t) => (
                      <label key={t} className="flex items-center gap-1">
                        <input type="radio" checked={cur.type === t} readOnly /> {t}
                      </label>
                    ))}
                  </div>
                  <div className="grid gap-1.5">
                    {FLAGS.map((f) => (
                      <label key={f} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={props?.flags.includes(f) ?? false}
                          onChange={(e) =>
                            props &&
                            edit({
                              ...props,
                              flags: e.target.checked ? [...props.flags, f] : props.flags.filter((x) => x !== f),
                            })
                          }
                        />{" "}
                        {f}
                      </label>
                    ))}
                  </div>
                </div>
              ) : tab === "Remarks" ? (
                <div className="p-4">
                  <textarea
                    rows={4}
                    value={props?.remarks ?? ""}
                    onChange={(e) => props && edit({ ...props, remarks: e.target.value })}
                    className="w-full rounded border border-[#CBD5E0] px-2 py-1 text-xs"
                    placeholder="Remarks"
                  />
                </div>
              ) : (
                <p className="py-12 text-center text-xs text-[#8A94A6]">No records to view</p>
              )}
            </Card>
          )}
        </div>
      </div>
    </PayrollPage>
  );
}
