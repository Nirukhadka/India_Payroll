"use client";

import { HelpStrip, card, thRow } from "../../_hr-kit/hr-kit";
import { UiOnlyAction, useToggleSet } from "../backroom-ui";

const ITEMS = ["Employee Search Index Info", "Employee Category"];

export default function UpdateEmployeeInfoPage() {
  const [selected, toggle] = useToggleSet();
  return (
    <>
      <HelpStrip>
        <p>
          The <b>Update Employee info</b> page enables you to update the employee information in the back end if any
          information is missing in any report or payroll.
        </p>
      </HelpStrip>
      <div className={`${card} max-w-3xl overflow-hidden`}>
        <table className="w-full text-xs">
          <thead>
            <tr className={thRow}>
              <th className="w-10 px-3 py-2.5">
                <input
                  type="checkbox"
                  aria-label="Select all"
                  checked={selected.size === ITEMS.length}
                  onChange={() => {
                    for (const i of ITEMS) if ((selected.size === ITEMS.length) === selected.has(i)) toggle(i);
                  }}
                />
              </th>
              <th />
            </tr>
          </thead>
          <tbody>
            {ITEMS.map((i) => (
              <tr key={i} className="border-t border-[#E4E7EC]">
                <td className="px-3 py-2">
                  <input type="checkbox" aria-label={i} checked={selected.has(i)} onChange={() => toggle(i)} />
                </td>
                <td className="px-3 py-2">{i}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center gap-2">
        <UiOnlyAction label="Run Update" disabled={selected.size === 0} />
      </div>
    </>
  );
}
