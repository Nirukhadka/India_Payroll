"use client";

import { RecordTable } from "../../_parity/record-table";
import { SettingsScreen } from "../../_parity/ui";

export default function MailTemplatesPage() {
  return (
    <SettingsScreen
      title="Mail Templates"
      help={
        <>
          The <b>Mail Template List</b> page enables you to manage various Mail
          Templates that are used in the application. Click on{" "}
          <b>+ Add Mail Template</b> to create new Mail Template.
        </>
      }
    >
      <RecordTable
        kind="settings.misc.mail-templates"
        cols={[
          { key: "name", label: "Name" },
          { key: "category", label: "Category" },
          { key: "subject", label: "Subject" },
          { key: "body", label: "Body" },
        ]}
      />
    </SettingsScreen>
  );
}
