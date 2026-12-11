"use client";

import { InlineFilter, SettingsScreen, TaskTable } from "../../_parity/ui";

export default function EventNotificationPage() {
  return (
    <SettingsScreen
      title="Event Notification"
      help={
        <>
          The <b>Event Notification</b> page lists all Event Notifications
          present in the application. You can manage them as per your
          requirement. Click on <b>Add Notification</b> to create a new
          notification.
        </>
      }
    >
      <TaskTable
        kind="settings.misc.event-notification"
        filters={<InlineFilter label="Event Type" options={[]} />}
        addLabel="Add Notification"
        columns={["Event Type", "Recipient", "Policy"]}
        empty="Currently, there are no notifications for this type of event."
      />
    </SettingsScreen>
  );
}
