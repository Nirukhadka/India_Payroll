"use client";

import { useState } from "react";
import {
  LocalSave,
  SettingsScreen,
  card,
  field,
  useConfig,
} from "../../_parity/ui";

type Content = Record<string, { header: string; footer: string }>;

const PAGES = [
  "Home",
  "Payslips",
  "Leave Apply",
  "IT Declaration",
  "Help Desk",
  "Attendance",
];

export default function PageStaticContentPage() {
  const [page, setPage] = useState("");
  const { value, set, save } = useConfig<Content>(
    "settings.misc.page-static-content",
    {},
  );
  const cur = value[page] ?? { header: "", footer: "" };
  const box = (label: string, k: "header" | "footer", note: string) => (
    <label className="flex gap-3">
      <span className="w-20 pt-1 text-right text-[#6B7A90]">{label}</span>
      <span className="space-y-1">
        <textarea
          value={cur[k]}
          disabled={!page}
          onChange={(e) =>
            set({ ...value, [page]: { ...cur, [k]: e.target.value } })
          }
          className="h-24 w-96 rounded border border-[#CFD7E3] p-2 text-xs outline-none focus:border-[#3B5BDB]"
        />
        <span className="block text-[11px] text-[#6B7A90]">{note}</span>
      </span>
    </label>
  );
  return (
    <SettingsScreen
      title="Page Static Content"
      help={
        <>
          The <b>Page Static Content</b> page enables you to include additional
          content related to the organization on various pages. This additional
          content can be guidelines, instructions, help, or any other useful
          information to assist the employees in using the application.
        </>
      }
    >
      <div className={`${card} space-y-4 p-5 text-xs`}>
        <label className="flex items-center gap-3">
          <span className="w-20 text-right text-[#6B7A90]">Page</span>
          <select
            value={page}
            onChange={(e) => setPage(e.target.value)}
            className={`${field} w-56`}
          >
            <option value="">----Select----</option>
            {PAGES.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        {box(
          "Header",
          "header",
          "Note: This content will appear before all other page content",
        )}
        {box(
          "Footer",
          "footer",
          "Note: This content will appear at the bottom, after all other page content",
        )}
        <div className="pl-[92px]">
          <LocalSave onSave={() => void save()} />
        </div>
      </div>
    </SettingsScreen>
  );
}
