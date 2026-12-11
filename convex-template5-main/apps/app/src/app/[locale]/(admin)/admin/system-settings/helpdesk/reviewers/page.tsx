"use client";

import {
  ConfigForm,
  HELPDESK_CATEGORIES,
  LocalSave,
  SettingsScreen,
  btnPrimary,
  card,
  field,
  td,
  th,
} from "../../_parity/ui";

// Tickets are listed to workspace admins (workflowOperations.listHelpDeskTicketsAdmin);
// the reviewer/manager per category is stored as a setting.
export default function HelpDeskReviewersPage() {
  return (
    <SettingsScreen
      title="Help Desk Reviewers"
      help={
        <>
          The <b>Help Desk Reviewers</b> page lists the Reviewers for each
          category of a Help Desk query or Help Desk Ticket. Typically, you can
          assign a Reviewer and a Manager (the person to whom it gets escalated)
          for each category.
        </>
      }
    >
      <div className="flex justify-end">
        <button
          type="button"
          className={btnPrimary}
          disabled
          title="Set the reviewer for each category in the table below"
        >
          + Add Ticket Reviewer
        </button>
      </div>
      <ConfigForm
        configKey="settings.helpdesk.reviewers"
        className={`${card} space-y-3 overflow-x-auto pb-3`}
      >
        <table className="w-full border-collapse">
          <thead>
            <tr>
              {["Category", "Reviewer", "Manager"].map((c) => (
                <th key={c} className={th}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF0F4]">
            {HELPDESK_CATEGORIES.map((c) => (
              <tr key={c}>
                <td className={td}>{c}</td>
                {["reviewer", "manager"].map((f) => (
                  <td key={f} className={td}>
                    <input
                      name={`${c}.${f}`}
                      defaultValue="Admin"
                      className={`${field} w-40`}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="px-3">
          <LocalSave />
        </div>
      </ConfigForm>
    </SettingsScreen>
  );
}
