"use client";

import { SCHEME, useLeaveTypes } from "../../_parity/leave";
import {
  AddedCards,
  Loading,
  SettingsScreen,
  card,
  td,
  th,
} from "../../_parity/ui";

export default function LeaveSchemePage() {
  const types = useLeaveTypes();
  return (
    <SettingsScreen
      title="Leave Scheme"
      help={
        <>
          The <b>Leave Scheme</b> page allows you to create a scheme for Leave
          Types and map it with employees. The Leave Schemes already made are
          also displayed on this page with the option to edit them. Click{" "}
          <b>+ Add New Scheme</b> to create new Leave Schemes.
        </>
      }
    >
      <div className="max-w-3xl space-y-2">
        <AddedCards
          kind="settings.leave.leave-scheme"
          addLabel="+ Add New Scheme"
        />
        <div className={`${card} space-y-3 p-4`}>
          <p className="text-sm font-semibold text-[#1F2D3D]">{SCHEME}</p>
          {!types ? (
            <Loading />
          ) : (
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={th}>Leave Type</th>
                  <th className={th}>Leave Policy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F4]">
                {types.map((t) => (
                  <tr key={t.key}>
                    <td className={td}>{t.name}</td>
                    <td className={td}>
                      {t.name} ({t.code})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </SettingsScreen>
  );
}
