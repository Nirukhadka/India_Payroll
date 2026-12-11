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

export default function HelpDeskCategoryPage() {
  return (
    <SettingsScreen
      title="Help Desk Category"
      help={
        <>
          The <b>Help Desk Category</b> page lists the various categories on
          which employees can raise Help Desk queries. Click{" "}
          <b>+ Add Category</b> to create a category.
        </>
      }
    >
      <div className="flex justify-end">
        <button
          type="button"
          className={btnPrimary}
          disabled
          title="Ticket categories are fixed by the Help Desk module"
        >
          + Add Category
        </button>
      </div>
      <ConfigForm
        configKey="settings.helpdesk.category"
        className={`${card} space-y-3 overflow-x-auto pb-3`}
      >
        <table className="w-full border-collapse">
          <thead>
            <tr>
              {[
                "Description",
                "Response Time(Days)",
                "Escalation Period(Days)",
                "Escalation Points",
                "Enabled / Disabled",
              ].map((c) => (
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
                {["response", "escalation"].map((f) => (
                  <td key={f} className={td}>
                    <input
                      name={`${c}.${f}`}
                      type="number"
                      min={0}
                      step="0.5"
                      defaultValue="0"
                      className={`${field} w-20`}
                    />
                  </td>
                ))}
                <td className={td}>
                  <input name={`${c}.points`} className={`${field} w-32`} />
                </td>
                <td className={td}>
                  <input
                    name={`${c}.enabled`}
                    type="checkbox"
                    defaultChecked
                    className="accent-[#3B5BDB]"
                  />
                </td>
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
