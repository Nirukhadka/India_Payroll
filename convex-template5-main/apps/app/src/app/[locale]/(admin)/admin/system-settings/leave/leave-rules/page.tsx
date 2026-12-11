"use client";

import { useState } from "react";
import { SCHEME, grantText, useLeaveTypes } from "../../_parity/leave";
import {
  AddedCards,
  Loading,
  SettingsScreen,
  SubTabs,
  card,
} from "../../_parity/ui";

export default function LeaveRulesPage() {
  const types = useLeaveTypes();
  const [tab, setTab] = useState("Leave Rules");
  return (
    <SettingsScreen
      title="Leave Rules"
      help={
        <>
          The <b>Leave Rules</b> page explains the applicable rules once leave
          is applied, approved, en-cashed, and so on. Typically a rule is built
          for each Leave Type. The rules are used whenever an employee or a user
          performs a Leave transaction.
        </>
      }
    >
      <SubTabs
        tabs={["Leave Rules", "Rules Gallery"]}
        active={tab}
        onChange={setTab}
      />
      {tab === "Rules Gallery" ? (
        <p className="py-10 text-center text-xs text-[#6B7A90]">
          No records to view
        </p>
      ) : (
        <div className="max-w-3xl space-y-2">
          <AddedCards
            kind="settings.leave.leave-rules"
            addLabel="+ Add New Rule"
          />
          {!types && <Loading />}
          <div className={`${card} divide-y divide-[#EEF0F4]`}>
            {types?.map((t) => (
              <div key={t.key} className="space-y-1 px-4 py-3">
                <p className="text-sm font-semibold text-[#1F2D3D]">
                  {t.name} ({t.code})
                </p>
                <p className="text-xs">{grantText(t)}</p>
                <p className="text-[11px] text-[#6B7A90]">
                  Used in the following schemes{" "}
                  <span className="text-[#3B5BDB]">{SCHEME}</span>
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </SettingsScreen>
  );
}
