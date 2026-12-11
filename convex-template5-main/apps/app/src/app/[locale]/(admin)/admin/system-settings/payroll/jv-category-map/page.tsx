"use client";

import { HelpStrip } from "../../../_hr-kit/hr-kit";
import { useConfig, useRecords } from "../../_parity/ui";
import { SaveButton, inputCls } from "../../_ui";

export default function JvCategoryMapPage() {
  const templates = useRecords<{ name?: string }>(
    "settings.payroll.jv-template",
  );
  const cfg = useConfig("settings.payroll.jv-category-map", { template: "" });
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
          The JV Category Map page allows you to choose a JV template. The JVs
          are then generated based on the chosen template.
        </p>
      </HelpStrip>
      <label className="flex items-center gap-6 pl-6 text-xs text-slate-700">
        JV Template
        <select
          aria-label="JV Template"
          className={inputCls}
          value={cfg.value.template}
          onChange={(e) => cfg.set({ template: e.target.value })}
        >
          <option value="">-- Select Template --</option>
          {(templates.rows ?? []).map((t) => (
            <option key={t._id}>{t.data.name}</option>
          ))}
        </select>
        <SaveButton onSave={() => cfg.save()} />
      </label>
    </>
  );
}
