"use client";

import { InlineFilter, SettingsScreen, TaskTable } from "../../_parity/ui";

export default function MailEventHandlersPage() {
  return (
    <SettingsScreen
      title="Mail Event Handlers"
      help={
        <>
          The <b>Mail Event Handlers</b> page allows you to configure new event
          handlers in the application. You can view a list of existing event
          handlers that you can manage on the page.
        </>
      }
    >
      <TaskTable
        kind="settings.misc.mail-event-handlers"
        filters={<InlineFilter label="Event Type" options={[]} />}
        addLabel="Add Task"
        columns={["Event Type", "Recipient", "Policy"]}
        empty="Currently, there are no tasks for this type of event."
      />
    </SettingsScreen>
  );
}
