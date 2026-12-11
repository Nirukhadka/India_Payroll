"use client";

import {
  Check,
  ConfigForm,
  LocalSave,
  SettingsScreen,
  card,
  field,
} from "../../_parity/ui";

export default function HelpDeskOptionsPage() {
  return (
    <SettingsScreen
      title="Help Desk Options"
      help={
        <>
          The <b>Help Desk Options</b> page enables you to set up your help desk
          options such as Auto close tickets days, and Employee Category.
        </>
      }
    >
      <ConfigForm
        configKey="settings.helpdesk.options"
        className={`${card} space-y-4 p-5 text-xs`}
      >
        <label className="flex items-center gap-3">
          <span className="w-44 text-[#6B7A90]">Auto close tickets after:</span>
          <input inputMode="numeric" className={`${field} w-20`} /> days
        </label>
        <label className="flex items-center gap-3">
          <span className="w-44 text-[#6B7A90]">Employee Category:</span>
          <select className={`${field} w-44`}>
            {[
              "Division",
              "Cost Center",
              "Grade",
              "Designation",
              "Location",
              "Department",
            ].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
        <Check label="Escalate tickets" />
        <p className="text-[#6B7A90]">
          Need multiple reviewers based on ticket type or employee category
        </p>
        <div className="border-t border-[#E4E7EC] pt-4">
          <LocalSave />
        </div>
      </ConfigForm>
    </SettingsScreen>
  );
}
