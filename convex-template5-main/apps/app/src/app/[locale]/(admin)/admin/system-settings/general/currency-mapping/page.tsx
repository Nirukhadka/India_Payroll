"use client";

import { HelpStrip } from "../../../_hr-kit/hr-kit";
import { ConfigForm } from "../../_parity/ui";
import { SaveButton, inputCls } from "../../_ui";

export default function CurrencyMappingPage() {
  return (
    <>
      <HelpStrip
        explore={
          <>
            Explore the Currency Mapping page with{" "}
            <span className="text-sky-600">Help-Doc</span>, watching{" "}
            <span className="text-sky-600">How-to Videos</span> and{" "}
            <span className="text-sky-600">FAQ</span>.
          </>
        }
      >
        <p>
          The Currency Mapping page allows you to map the currency for your
          selected categories. For example, you can map INR as currency for
          Bangalore Location.
        </p>
      </HelpStrip>
      <ConfigForm
        configKey="settings.general.currency-mapping"
        className="space-y-3"
      >
        <label className="flex items-center gap-4 text-xs text-slate-700">
          Choose Currency category which will be associated with employee&apos;s
          home currency
          <select
            aria-label="Home Currency Category"
            className={inputCls}
            defaultValue=""
          >
            <option value="" />
            <option>Company</option>
            <option>Location</option>
            <option>Department</option>
          </select>
        </label>
        <SaveButton />
      </ConfigForm>
    </>
  );
}
