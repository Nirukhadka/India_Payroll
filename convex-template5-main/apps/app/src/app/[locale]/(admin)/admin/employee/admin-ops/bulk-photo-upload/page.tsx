"use client";

import { useState } from "react";
import { btnPrimary } from "../../../_hr-kit/hr-kit";
import { useUploadFile } from "../../../_hr-kit/records-table";
import {
  DataTable,
  empNo,
  fmtDate,
  useParityRecords,
} from "../../../payroll/_components/payroll-parity-ui";
import { EmployeePage, useEmployees } from "../../_components/employee-ui";

type Log = { date: string; file: string; status: string; log: string };

export default function BulkPhotoUploadPage() {
  const { ws, employees } = useEmployees();
  const history = useParityRecords<Log>("employee.admin-ops.bulk-photo-upload");
  const photos = useParityRecords("employee.photo");
  const upload = useUploadFile();
  const [busy, setBusy] = useState(false);
  const rows = [...(history.rows ?? [])].sort((a, b) => b.updatedAt - a.updatedAt);

  // Each photo is named after the employee number, e.g. EMP001.jpg.
  const onFiles = async (list: FileList | null) => {
    if (!ws || !list?.length) return;
    setBusy(true);
    const misses: string[] = [];
    let done = 0;
    for (const f of Array.from(list)) {
      const code = f.name.replace(/\.[^.]+$/, "").trim().toLowerCase();
      const e = employees?.find((x) => empNo(x).toLowerCase() === code);
      if (!e) {
        misses.push(f.name);
        continue;
      }
      try {
        const fileId = await upload(ws, f);
        const old = photos.rows?.find((r) => r.employeeId === e._id);
        await photos.save({ fileId }, { id: old?._id, employeeId: e._id });
        done++;
      } catch {
        misses.push(f.name);
      }
    }
    await history.save({
      date: new Date().toISOString(),
      file: `${list.length} photo(s)`,
      status: misses.length ? "Completed with errors" : "Completed",
      log: `${done} uploaded${misses.length ? `; not matched/failed: ${misses.join(", ")}` : ""}`,
    });
    setBusy(false);
  };

  return (
    <EmployeePage
      title="Bulk Photo Upload"
      help={
        <p>
          greytHR is equipped to upload photos in bulk from the{" "}
          <b>Bulk Photo Upload</b> page. This saves time in the manual upload of
          each employee&apos;s photos and the errors that may creep in due to
          the repetitive nature of the task.
        </p>
      }
    >
      <div className="space-y-2 lg:w-2/3">
        <div className="flex items-center justify-end gap-3">
          <span className="text-[11px] text-[#6B7A90]">Name each photo with the employee number (e.g. EMP001.jpg)</span>
          <label className={`${btnPrimary} cursor-pointer`}>
            {busy ? "Uploading..." : "Upload Photos"}
            <input
              type="file"
              multiple
              accept=".png,.jpg,.jpeg,.webp"
              className="hidden"
              disabled={busy}
              onChange={(ev) => {
                onFiles(ev.target.files);
                ev.target.value = "";
              }}
            />
          </label>
        </div>
        <p className="text-[11px] font-semibold text-[#394657]">
          Last {rows.length} Out Of {rows.length} Uploaded File(s)
        </p>
        <DataTable
          columns={["Date", "File", "Status", "Log"]}
          total={rows.length}
          minHeight={80}
          empty={
            <p className="px-3 py-4 text-sm font-semibold text-[#394657]">
              No history available.
            </p>
          }
        >
          {rows.map((r) => (
            <tr key={r._id}>
              <td className="px-3 py-2">{fmtDate(r.data.date)}</td>
              <td className="px-3 py-2">{r.data.file}</td>
              <td className="px-3 py-2">{r.data.status}</td>
              <td className="px-3 py-2">{r.data.log}</td>
            </tr>
          ))}
        </DataTable>
      </div>
    </EmployeePage>
  );
}
