"use client";

import { RecordTable } from "../../_parity/record-table";
import { SettingsScreen } from "../../_parity/ui";

export default function ReportOptionsPage() {
  return (
    <SettingsScreen
      title="Report Options"
      help={
        <>
          The <b>Report Options</b> page enables you to manage various options
          or parameters related to the Reports module.
        </>
      }
    >
      <div className="max-w-5xl">
        <RecordTable
          kind="settings.misc.report-options"
          cols={[
            { key: "name", label: "Name" },
            { key: "description", label: "Description" },
            { key: "value", label: "Value" },
          ]}
        />
      </div>
    </SettingsScreen>
  );
}
