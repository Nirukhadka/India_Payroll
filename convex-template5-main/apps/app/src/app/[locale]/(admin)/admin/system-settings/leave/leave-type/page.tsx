"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { useLeaveTypes } from "../../_parity/leave";
import {
  Check,
  ConfigForm,
  LocalSave,
  Loading,
  SettingsScreen,
  SubTabs,
  btnOutline,
  card,
  field,
} from "../../_parity/ui";

export default function LeaveTypePage() {
  const types = useLeaveTypes();
  const [tab, setTab] = useState("Leave Types");
  const [open, setOpen] = useState<string | null>(null);
  return (
    <SettingsScreen
      title="Leave Type"
      help={
        <>
          The <b>Leave Type</b> page lists all types of leave that apply to your
          organization. You can manage the Leave Types as per your requirement.
          Click <b>+ Add Leave Type</b> to create a new Leave Type. The{" "}
          <b>Leave Types Gallery</b> section displays the commonly used Leave
          Types.
        </>
      }
    >
      <SubTabs
        tabs={["Leave Types", "Leave Types Gallery"]}
        active={tab}
        onChange={setTab}
      />
      {tab === "Leave Types Gallery" ? (
        <p className="py-10 text-center text-xs text-[#6B7A90]">
          No records to view
        </p>
      ) : (
        <div className="max-w-3xl space-y-2">
          <div className="flex justify-end">
            <button
              type="button"
              className={btnOutline}
              disabled
              title="Leave types are fixed by the leave engine"
            >
              + Add Leave Type
            </button>
          </div>
          {!types && <Loading />}
          {types?.map((t, i) => (
            <div key={t.key} className={card}>
              <button
                type="button"
                onClick={() => setOpen(open === t.key ? null : t.key)}
                className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-[#1F2D3D]"
              >
                {t.name} - {t.code}
                <ChevronDown className="h-4 w-4 text-[#6B7A90]" />
              </button>
              {open === t.key && (
                <ConfigForm
                  configKey={`settings.leave.leave-type.${t.key}`}
                  className="grid gap-3 border-t border-[#E4E7EC] p-4 text-xs md:grid-cols-2"
                >
                  <label className="space-y-1">
                    <span className="block text-[#6B7A90]">Leave Name</span>
                    <input
                      defaultValue={t.name}
                      className={`${field} w-full`}
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="block text-[#6B7A90]">Code</span>
                    <input
                      defaultValue={t.code}
                      className={`${field} w-full`}
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="block text-[#6B7A90]">Sort Order</span>
                    <input defaultValue={i + 1} className={`${field} w-full`} />
                  </label>
                  <div className="flex items-end">
                    <Check
                      label="Allow employee to apply for the leave."
                      defaultChecked={t.key !== "lop"}
                    />
                  </div>
                  <label className="space-y-1 md:col-span-2">
                    <span className="block text-[#6B7A90]">Description</span>
                    <textarea className="w-full rounded border border-[#CFD7E3] p-2 text-xs outline-none" />
                  </label>
                  <div className="flex gap-2 md:col-span-2">
                    <LocalSave />
                    <button
                      type="button"
                      className={btnOutline}
                      onClick={() => setOpen(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </ConfigForm>
              )}
            </div>
          ))}
        </div>
      )}
    </SettingsScreen>
  );
}
