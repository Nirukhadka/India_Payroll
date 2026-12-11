"use client";

import { api } from "@v1/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { btnPrimary } from "../../../_hr-kit/hr-kit";
import {
  DataTable,
  InlineForm,
  fmtDate,
} from "../../../payroll/_components/payroll-parity-ui";
import {
  EmployeePage,
  FilterPill,
  useWorkspaceId,
} from "../../_components/employee-ui";

export default function BulletinBoardPage() {
  const ws = useWorkspaceId();
  const bulletins = useQuery(
    api.engage.listAnnouncements,
    ws ? { workspaceId: ws } : "skip",
  );
  const rows = bulletins ?? [];
  const create = useMutation(api.engage.createAnnouncement);
  const [adding, setAdding] = useState(false);
  return (
    <EmployeePage
      title="Bulletin Board"
      help={
        <p>
          You can <b>Publish Official Bulletins</b>, <b>Online Newsletters</b>,
          or <b>Office Memos</b> to all or specific groups of employees across
          the organization from the <b>Bulletin Board</b> page. The bulletins
          can have file attachments and expiry dates. After the expiry date, the
          Bulletins are not visible.
        </p>
      }
    >
      <div className="flex items-center justify-between">
        <FilterPill label="Status" options={["Open", "Closed"]} />
        <button type="button" className={btnPrimary} onClick={() => setAdding(true)}>
          Add Bulletin
        </button>
      </div>
      {adding && ws && (
        <InlineForm
          fields={[
            { key: "category", label: "Category", options: ["general", "hr", "event", "policy"], required: true },
            { key: "title", label: "Title", required: true },
            { key: "content", label: "Content", required: true },
          ]}
          onCancel={() => setAdding(false)}
          onSubmit={async (v) => {
            try {
              await create({
                workspaceId: ws,
                title: v.title ?? "",
                content: v.content ?? "",
                category: v.category as "general" | "hr" | "event" | "policy",
              });
              toast.success("Saved");
              setAdding(false);
            } catch (e) {
              toast.error(e instanceof Error ? e.message : "Failed");
            }
          }}
        />
      )}
      <DataTable
        columns={["Category", "Title", "Posted date", "Rank"]}
        total={rows.length}
        minHeight={480}
      >
        {rows.map((b, i) => (
          <tr key={b._id}>
            <td className="px-3 py-2 capitalize">{b.category}</td>
            <td className="px-3 py-2">{b.title}</td>
            <td className="px-3 py-2">{fmtDate(b.createdAt)}</td>
            <td className="px-3 py-2">{i + 1}</td>
          </tr>
        ))}
      </DataTable>
    </EmployeePage>
  );
}
