"use client";

import { HelpStrip } from "../../../_hr-kit/hr-kit";
import { useConfig } from "../../_parity/ui";
import { FieldRow, SaveButton, inputCls } from "../../_ui";

const FIELDS = [
  "Minimum Password Length",
  "Password Expiry Limit",
  "Expiry Reminder Days",
  "Memory List Size",
  "Allowed Invalid Login Attempts",
  "Welcome Mail Password Expiry Days",
];

export default function PasswordOptionsPage() {
  const { value, set, save } = useConfig<{
    values: Record<string, string>;
    force: boolean;
  }>("settings.general.password-options", { values: {}, force: false });
  const { values, force } = value;
  return (
    <>
      <HelpStrip>
        <p>
          The Password Options page allows you to set Password strength options
          such as length, expiry age, or maximum invalid login attempts.
        </p>
      </HelpStrip>
      <div className="space-y-3 py-2">
        {FIELDS.map((f) => (
          <FieldRow key={f} label={f} required>
            <input
              type="number"
              min={0}
              aria-label={f}
              value={values[f] ?? ""}
              onChange={(e) =>
                set({ ...value, values: { ...values, [f]: e.target.value } })
              }
              className={`${inputCls} w-24`}
            />
          </FieldRow>
        ))}
        <label className="flex items-center gap-2 text-xs text-slate-700">
          <input
            type="checkbox"
            checked={force}
            onChange={(e) => set({ ...value, force: e.target.checked })}
          />
          Force user to change password on password expiry
        </label>
      </div>
      <SaveButton onSave={() => void save()} />
    </>
  );
}
