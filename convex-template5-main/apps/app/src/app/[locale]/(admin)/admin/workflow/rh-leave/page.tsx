"use client";

import { LeaveTypeInbox } from "../leave-type-inbox";

export default function RestrictedHolidayWorkflowPage() {
  return <LeaveTypeInbox moduleId="rh-leave" moduleName="Restricted Holiday Leave" leaveType="restricted_holiday" />;
}
