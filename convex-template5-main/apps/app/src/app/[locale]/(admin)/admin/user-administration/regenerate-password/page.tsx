"use client";

import { useState } from "react";
import { HelpStrip, btnOutline, card, thRow } from "../../_hr-kit/hr-kit";
import { useAdminUsers } from "../use-admin-users";

export default function RegenerateUserPasswordPage() {
  const users = useAdminUsers();
  const [userId, setUserId] = useState("");
  const user = users?.find((u) => u._id === userId);

  return (
    <>
      <HelpStrip>
        <p>
          The <b>Regenerate User Password</b> page enables you to regenerate a password for a user. You can either
          generate and manually inform the user or send a mail with the new password.
        </p>
      </HelpStrip>

      <div className="max-w-3xl space-y-4 pl-8 pt-4">
        <label className="flex items-center gap-4 text-xs text-slate-600">
          User
          <select
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            className="w-60 rounded border border-[#CBD5E0] bg-white px-2 py-1.5 outline-none"
          >
            <option value="" />
            {(users ?? []).map((u) => (
              <option key={u._id} value={u._id}>
                {u.name}
              </option>
            ))}
          </select>
        </label>

        <div className={card}>
          <table className="w-full text-xs">
            <thead>
              <tr className={thRow}>
                <th className="px-3 py-2 text-left font-medium">Email ID</th>
                <th className="px-3 py-2 text-left font-medium">Last Login</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-[#E4E7EC]">
                <td className="px-3 py-2">{user?.email ?? ""}</td>
                <td className="px-3 py-2">-</td>
              </tr>
              <tr className="border-t border-[#E4E7EC]">
                <td className="px-3 py-2 text-slate-500">Password Changed On</td>
                <td className="px-3 py-2">-</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="flex gap-2">
          <button type="button" disabled title="Password regeneration is not available here" className={btnOutline}>
            Generate &amp; View
          </button>
          <button type="button" disabled title="Password regeneration is not available here" className={btnOutline}>
            Generate &amp; Mail
          </button>
          <button type="button" onClick={() => setUserId("")} className={btnOutline}>
            Cancel
          </button>
        </div>
      </div>
    </>
  );
}
