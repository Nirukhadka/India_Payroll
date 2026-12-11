"use client";

import { SCHEME } from "../../_parity/leave";
import {
  LocalSave,
  SettingsScreen,
  card,
  field,
  td,
  th,
  useConfig,
} from "../../_parity/ui";

// Attendance (attendance.ts) marks "Off" days as weekly off; default is Sunday off.
const WEEKS = [1, 2, 3, 4, 5];
const DEFAULT = {
  sat: WEEKS.map(() => "Working"),
  sun: WEEKS.map(() => "Off"),
};
type Day = keyof typeof DEFAULT;

export default function WeekendPolicyPage() {
  const { value, set, save } = useConfig(
    "settings.leave.weekend-policy",
    DEFAULT,
  );
  const cell = (d: Day, i: number) => (
    <select
      aria-label={`${d} week ${i + 1}`}
      value={value[d][i]}
      onChange={(e) =>
        set({
          ...value,
          [d]: value[d].map((x, j) => (j === i ? e.target.value : x)),
        })
      }
      className={field}
    >
      <option>Working</option>
      <option>Off</option>
    </select>
  );
  return (
    <SettingsScreen
      title="Weekend Policy"
      help={
        <>
          The <b>Weekend Policy</b> page lists the Weekend Policies applicable
          to your organization. Organizations can follow their own policy to
          define a week (weekdays and weekends). Click <b>+ Add New Policy</b>{" "}
          to add a new Weekend Policy.
        </>
      }
    >
      <div className="max-w-3xl space-y-2">
        <div className={`${card} space-y-3 p-4`}>
          <p className="text-sm font-semibold text-[#1F2D3D]">
            General weekend policy
          </p>
          <table className="w-full max-w-md border-collapse">
            <thead>
              <tr>
                <th className={th} />
                <th className={th}>Saturday</th>
                <th className={th}>Sunday</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF0F4]">
              {WEEKS.map((w, i) => (
                <tr key={w}>
                  <td className={td}>Week {w}</td>
                  <td className={td}>{cell("sat", i)}</td>
                  <td className={td}>{cell("sun", i)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-[11px] text-[#6B7A90]">
            Used in the following schemes{" "}
            <span className="text-[#3B5BDB]">{SCHEME}</span>
          </p>
          <LocalSave onSave={() => save()} />
        </div>
      </div>
    </SettingsScreen>
  );
}
