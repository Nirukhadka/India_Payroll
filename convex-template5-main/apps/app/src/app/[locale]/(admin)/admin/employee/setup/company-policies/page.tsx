"use client";

import { api } from "@v1/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { FileText } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { UPLOAD_ACCEPT, useUploadFile } from "../../../_hr-kit/records-table";
import { fmtDate, useParityRecords } from "../../../payroll/_components/payroll-parity-ui";
import { EmployeePage, useWorkspaceId } from "../../_components/employee-ui";

const TABS = ["Company Policies", "Forms"] as const;

export default function CompanyPoliciesPage() {
  const ws = useWorkspaceId();
  const files = useQuery(api.files.list, ws ? { workspaceId: ws } : "skip");
  const [tab, setTab] = useState<(typeof TABS)[number]>("Company Policies");
  // Forms are workspace-visible files tagged in parityRecords; everything else shared is a policy.
  const forms = useParityRecords<{ fileId: string }>("employee.setup.forms");
  const formIds = new Set((forms.rows ?? []).map((r) => r.data.fileId));
  const isForms = tab === "Forms";
  const policies = (files ?? []).filter(
    (f) => f.isWorkspacePolicy && formIds.has(f._id) === isForms,
  );
  const noun = tab === "Company Policies" ? "Company Policy" : "Form";
  const upload = useUploadFile();
  const removeFile = useMutation(api.files.remove);
  const [busy, setBusy] = useState(false);
  const onFile = async (f?: File) => {
    if (!ws || !f) return;
    setBusy(true);
    try {
      const fileId = await upload(ws, f, true);
      if (isForms) await forms.save({ fileId });
      else toast.success("Saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    }
    setBusy(false);
  };
  const createBtn = (cls: string) => (
    <label className={`${cls} cursor-pointer`}>
      {busy ? "Uploading..." : `Create New ${noun} →`}
      <input
        type="file"
        accept={UPLOAD_ACCEPT}
        className="hidden"
        disabled={busy}
        onChange={(ev) => {
          onFile(ev.target.files?.[0]);
          ev.target.value = "";
        }}
      />
    </label>
  );

  return (
    <EmployeePage title="Company Policies & Forms">
      <div className="rounded border border-[#E4E7EC] bg-white p-4">
        <div className="mb-4 flex gap-1 border-b border-[#E4E7EC]">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3 py-2 text-xs ${
                tab === t
                  ? "border-b-2 border-[#0D9488] text-[#394657]"
                  : "text-[#6B7A90]"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        {policies.length > 0 ? (
          <div className="space-y-2">
          <div className="flex justify-end">
            {createBtn("rounded bg-[#1EA7F0] px-4 py-1.5 text-xs text-white hover:bg-[#1691D4]")}
          </div>
          <div className="divide-y divide-[#EEF0F4] rounded border border-[#E4E7EC] text-xs">
            {policies.map((f) => (
              <div
                key={f._id}
                className="flex items-center justify-between px-3 py-2"
              >
                <span className="flex items-center gap-2">
                  <FileText className="h-3.5 w-3.5 text-[#6B7A90]" />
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
                    f.name
                  )}
                </span>
                <span className="flex items-center gap-3 text-[#6B7A90]">
                  {fmtDate(f.createdAt)}
                  <button
                    type="button"
                    className="text-red-600 hover:underline"
                    onClick={async () => {
                      if (!window.confirm(`Delete ${f.name}?`)) return;
                      await removeFile({ fileId: f._id });
                      const r = forms.rows?.find((x) => x.data.fileId === f._id);
                      if (r) await forms.remove(r._id);
                    }}
                  >
                    Delete
                  </button>
                </span>
              </div>
            ))}
          </div>
          </div>
        ) : (
          <div className="flex flex-col items-center rounded border border-[#E4E7EC] py-14 text-center">
            <FileText className="h-14 w-14 text-[#C9D3E6]" />
            <p className="mt-4 text-xs text-[#394657]">
              Let&apos;s create your first {noun}
            </p>
            <p className="mt-1 text-[11px] text-[#6B7A90]">
              Empower your organization by enforcing industry best practices
              through these {tab === "Forms" ? "forms" : "company policies"}.
            </p>
            {createBtn("mt-4 rounded bg-[#1EA7F0] px-4 py-1.5 text-xs text-white hover:bg-[#1691D4]")}
          </div>
        )}
      </div>
    </EmployeePage>
  );
}
