"use client";

import { SettingsScreen, card, field, th } from "../../_parity/ui";

export default function ProjectionMapPage() {
  return (
    <SettingsScreen
      title="Projection Map"
      help={
        <>
          During tax computation, the regular salary components have to be
          projected for the whole year before consideration. In this{" "}
          <b>Income Tax - Projection Map</b> page, each salary component is
          linked to its corresponding projection component so that the income
          tax processor can work correctly.
          <br />
          <b>NOTE:</b> As this impacts the tax computation, you can edit these
          settings only if you are fully aware of the exact implications.
        </>
      }
    >
      <div>
        <p className="mb-1 text-xs text-[#6B7A90]">Section</p>
        <select className={`${field} w-48`}>
          <option>----All----</option>
        </select>
      </div>
      <div className={`${card} max-w-4xl`}>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={th}>Source Item Name</th>
              <th className={th}>Target Item Name</th>
            </tr>
          </thead>
        </table>
        <p className="py-14 text-center text-xs text-[#6B7A90]">
          No records to view
        </p>
      </div>
    </SettingsScreen>
  );
}
