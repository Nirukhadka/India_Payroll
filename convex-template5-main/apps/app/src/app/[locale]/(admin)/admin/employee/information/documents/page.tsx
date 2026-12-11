"use client";

import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { btnPrimary } from "../../../_hr-kit/hr-kit";
import { UPLOAD_ACCEPT, useUploadFile } from "../../../_hr-kit/records-table";
import { fmtDate, useParityRecords } from "../../../payroll/_components/payroll-parity-ui";
import { EmployeeRecordPage, FilterPill } from "../../_components/employee-ui";

const TABS = [
  "Documents",
  "Payslips",
  "Form 16",
  "Company Policies",
  "Forms",
] as const;
const KIND = "employee.information.documents";
const CATEGORIES = ["Education", "Address Proof", "Identity Proof", "Previous Employment", "Other"];

export default function EmployeeDocumentsPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Documents");
  return (
    <EmployeeRecordPage
      title="Employee Documents"
      help={
        <p>
          View and manage soft copies of an employee&apos;s document from the{" "}
          <b>Employee Documents</b> page. Documents available under the{" "}
          <b>Documents</b> tab can be <b>Education</b> Documents,{" "}
          <b>Address Proof</b> Documents, <b>Previous employment-related</b>{" "}
          documents, etc. Click <b>Add Documents</b> to add new documents.
        </p>
      }
    >
      {(e, ws) => (
        <>
          <div className="flex gap-1 border-b border-[#E4E7EC] bg-white px-2">
            {TABS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`px-3 py-2 text-xs ${
                  tab === t
                    ? "border-b-2 border-[#3B5BDB] text-[#394657]"
                    : "text-[#3B5BDB]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="lg:w-2/3 space-y-3">
            {tab === "Documents" ? (
              <EmployeeDocs ws={ws} employeeId={e._id} />
            ) : tab === "Company Policies" ? (
              <PolicyList ws={ws} />
            ) : (
              <NoDocs />
            )}
          </div>
        </>
      )}
    </EmployeeRecordPage>
  );
}

function NoDocs() {
  return (
    <div className="rounded bg-[#E7F3FB] px-3 py-2 text-xs text-[#3B6E9C]">
      There are no documents available
    </div>
  );
}

function PolicyList({ ws }: { ws: Id<"workspaces"> }) {
  const files = useQuery(api.files.list, { workspaceId: ws });
  const policies = (files ?? []).filter((f) => f.isWorkspacePolicy);
  if (policies.length === 0) return <NoDocs />;
  return (
    <div className="divide-y divide-[#EEF0F4] rounded border border-[#E4E7EC] bg-white text-xs">
      {policies.map((f) => (
        <div
          key={f._id}
          className="flex items-center justify-between px-3 py-2"
        >
          {f.url ? (
            <a
              href={f.url}
              target="_blank"
              rel="noreferrer"
              className="text-[#3B5BDB] hover:underline"
            >
              {f.name}
            </a>
          ) : (
            <span>{f.name}</span>
          )}
          <span className="text-[#6B7A90]">{fmtDate(f.createdAt)}</span>
        </div>
      ))}
    </div>
  );
}

function EmployeeDocs({ ws, employeeId }: { ws: Id<"workspaces">; employeeId: string }) {
  const { rows, save, remove } = useParityRecords<{ fileId: Id<"files">; name: string; category: string }>(KIND);
  const files = useQuery(api.files.list, { workspaceId: ws });
  const removeFile = useMutation(api.files.remove);
  const upload = useUploadFile();
  const [category, setCategory] = useState("All");
  const [newCat, setNewCat] = useState(CATEGORIES[0] ?? "Other");
  const [busy, setBusy] = useState(false);
  const urls = new Map((files ?? []).map((f) => [f._id, f.url]));
  const docs = (rows ?? []).filter(
    (r) => r.employeeId === employeeId && (category === "All" || r.data.category === category),
  );

  const onFiles = async (list: FileList | null) => {
    if (!list?.length) return;
    setBusy(true);
    try {
      for (const f of Array.from(list)) {
        const fileId = await upload(ws, f);
        await save({ fileId, name: f.name, category: newCat }, { employeeId });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    }
    setBusy(false);
  };

  return (
    <>
      <div className="flex items-center justify-between">
        <FilterPill label="Category" options={["All", ...CATEGORIES]} value={category} onChange={setCategory} />
        <div className="flex items-center gap-2">
          <select
            aria-label="Document category"
            value={newCat}
            onChange={(ev) => setNewCat(ev.target.value)}
            className="rounded border border-[#CFD7E3] bg-white px-2 py-1 text-xs"
          >
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <label className={`${btnPrimary} cursor-pointer`}>
            {busy ? "Uploading..." : "Add Documents"}
            <input
              type="file"
              multiple
              accept={UPLOAD_ACCEPT}
              className="hidden"
              disabled={busy}
              onChange={(ev) => {
                onFiles(ev.target.files);
                ev.target.value = "";
              }}
            />
          </label>
        </div>
      </div>
      {docs.length === 0 ? (
        <NoDocs />
      ) : (
        <div className="divide-y divide-[#EEF0F4] rounded border border-[#E4E7EC] bg-white text-xs">
          {docs.map((d) => (
            <div key={d._id} className="flex items-center justify-between px-3 py-2">
              <a href={urls.get(d.data.fileId) ?? undefined} target="_blank" rel="noreferrer" className="text-[#3B5BDB] hover:underline">
                {d.data.name}
              </a>
              <span className="flex items-center gap-3 text-[#6B7A90]">
                {d.data.category} · {fmtDate(d.updatedAt)}
                <button
                  type="button"
                  className="text-red-600 hover:underline"
                  onClick={async () => {
                    if (!window.confirm(`Delete ${d.data.name}?`)) return;
                    await removeFile({ fileId: d.data.fileId }).catch(() => undefined);
                    remove(d._id);
                  }}
                >
                  Delete
                </button>
              </span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
