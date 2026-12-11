"use client";

import { useState } from "react";
import { btnOutline } from "../../../_hr-kit/hr-kit";
import { UPLOAD_ACCEPT, useUploadFile } from "../../../_hr-kit/records-table";
import {
  DataTable,
  empNo,
  useParityRecords,
} from "../../../payroll/_components/payroll-parity-ui";
import { EmployeePage, FilterPill, useEmployees } from "../../_components/employee-ui";

const CATEGORIES = ["Education", "Address Proof", "Identity Proof", "Previous Employment", "Other"];
type Batch = { document: string; category: string; pending: number; total: number; status: string; published: boolean };

export default function BulkDocumentUploadPage() {
  const { ws, employees } = useEmployees();
  const batches = useParityRecords<Batch>("employee.admin-ops.bulk-document-upload");
  const docs = useParityRecords("employee.information.documents");
  const upload = useUploadFile();
  const [category, setCategory] = useState("All");
  const [newCat, setNewCat] = useState(CATEGORIES[0] ?? "Other");
  const [busy, setBusy] = useState(false);
  const rows = (batches.rows ?? []).filter((r) => category === "All" || r.data.category === category);

  // Each file is named after the employee number, e.g. EMP001.pdf; it lands on that employee's Documents tab.
  const onFiles = async (list: FileList | null) => {
    if (!ws || !list?.length) return;
    setBusy(true);
    let done = 0;
    for (const f of Array.from(list)) {
      const code = f.name.replace(/\.[^.]+$/, "").trim().toLowerCase();
      const e = employees?.find((x) => empNo(x).toLowerCase() === code);
      if (!e) continue;
      try {
        const fileId = await upload(ws, f);
        await docs.save({ fileId, name: f.name, category: newCat }, { employeeId: e._id });
        done++;
      } catch {}
    }
    await batches.save({
      document: `${newCat} upload`,
      category: newCat,
      pending: list.length - done,
      total: list.length,
      status: done === list.length ? "Completed" : "Completed with errors",
      published: true,
    });
    setBusy(false);
  };

  return (
    <EmployeePage
      title="Bulk Document Upload"
      help={
        <p>
          The <b>Bulk Document Upload</b> page displays the history of bulk
          uploads of employee documents. This feature is handy when you have
          many employee documents to upload.
        </p>
      }
    >
      <div className="flex items-center justify-between">
        <FilterPill label="Category" options={["All", ...CATEGORIES]} value={category} onChange={setCategory} />
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[#6B7A90]">Name each file with the employee number (e.g. EMP001.pdf)</span>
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
          <label className={`${btnOutline} cursor-pointer`}>
            {busy ? "Uploading..." : "Upload Documents in Bulk"}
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
      <p className="text-[11px] font-semibold text-[#394657]">
        Last {rows.length} Uploaded File(s)
      </p>
      <DataTable
        columns={["Document", "Category", "Pending", "Total Files", "Status", "Publish/Unpublish"]}
        total={rows.length}
      >
        {rows.map((r) => (
          <tr key={r._id}>
            <td className="px-3 py-2">{r.data.document}</td>
            <td className="px-3 py-2">{r.data.category}</td>
            <td className="px-3 py-2">{r.data.pending}</td>
            <td className="px-3 py-2">{r.data.total}</td>
            <td className="px-3 py-2">{r.data.status}</td>
            <td className="px-3 py-2">
              <button
                type="button"
                className="text-[#3B5BDB] hover:underline"
                onClick={() => batches.save({ ...r.data, published: !r.data.published }, { id: r._id })}
              >
                {r.data.published ? "Unpublish" : "Publish"}
              </button>
            </td>
          </tr>
        ))}
      </DataTable>
    </EmployeePage>
  );
}
