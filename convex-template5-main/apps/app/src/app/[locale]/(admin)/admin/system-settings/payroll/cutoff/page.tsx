"use client";

import { HelpStrip } from "../../../_hr-kit/hr-kit";
import { ConfigForm } from "../../_parity/ui";
import { SaveButton, inputCls } from "../../_ui";

export default function CategoryCutoffPage() {
  return (
    <>
      <HelpStrip
        explore={
          <>
            Explore greytHR by <span className="text-sky-600">Help-Doc</span>,
            watching <span className="text-sky-600">How-to Videos</span> and{" "}
            <span className="text-sky-600">FAQ</span>.
          </>
        }
      >
        <p>
          The Category Based Cutoff page offers an advanced setting to enable
          accurate salary processing for each category for those organizations
          that use categories to group employees.
        </p>
      </HelpStrip>
      <ConfigForm configKey="settings.payroll.cutoff" className="space-y-4">
        <label className="flex items-center gap-4 text-xs text-slate-700">
          Please select a Category for payroll cutoff
          <select aria-label="Category" className={inputCls} defaultValue="">
            <option value="">--Please select a category--</option>
          </select>
        </label>
        <div className="pl-[420px]">
          <SaveButton />
        </div>
      </ConfigForm>
    </>
  );
}
