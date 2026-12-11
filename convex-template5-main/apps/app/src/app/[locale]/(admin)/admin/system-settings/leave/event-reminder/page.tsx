"use client";

import { SCHEME, useLeaveTypes } from "../../_parity/leave";
import { InlineFilter, SettingsScreen, TaskTable } from "../../_parity/ui";

export default function LeaveEventReminderPage() {
  const types = useLeaveTypes() ?? [];
  return (
    <SettingsScreen
      title="Leave Event Reminder"
      help={
        <>
          The <b>Leave Event Reminder</b> page lists all the activities that can
          be executed when a Leave event occurs. Click{" "}
          <b>Add Leave Event Reminder</b> to add a new activity with a Leave
          event.
        </>
      }
    >
      <TaskTable
        kind="settings.leave.event-reminder"
        filters={
          <>
            <InlineFilter
              label="Leave Type"
              options={types.map((t) => t.name)}
            />
            <InlineFilter label="Leave Scheme" options={[SCHEME]} />
            <InlineFilter
              label="Leave Category"
              options={["Leave", "Comp Off"]}
            />
          </>
        }
        addLabel="Add Leave Event Reminder"
        columns={[
          "Task Title",
          "Listener Type",
          "Scheme",
          "Category",
          "Policy",
        ]}
        empty="Currently, there are no tasks for this type of event."
      />
    </SettingsScreen>
  );
}
