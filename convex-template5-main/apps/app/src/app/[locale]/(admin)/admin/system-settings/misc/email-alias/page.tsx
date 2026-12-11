"use client";

import { RecordTable } from "../../_parity/record-table";
import { SettingsScreen } from "../../_parity/ui";

export default function EmailAliasPage() {
  return (
    <SettingsScreen
      title="Email Alias"
      help={
        <>
          The <b>Email Alias</b> page allows you to add an email alias and
          invoke the same mail ID when sending event notifications as email.
        </>
      }
    >
      <RecordTable
        kind="settings.misc.email-alias"
        cols={[
          { key: "alias", label: "Alias" },
          { key: "email", label: "Email" },
        ]}
      />
    </SettingsScreen>
  );
}
