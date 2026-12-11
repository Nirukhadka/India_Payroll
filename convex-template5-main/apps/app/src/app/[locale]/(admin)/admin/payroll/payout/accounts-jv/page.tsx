"use client";

import { PayrollScreen } from "../../_shared/payroll-screen";

// No accounts-JV backend exists yet: render greytHR's "not generated" state.
export default function AccountsJvPage() {
  return (
    <PayrollScreen
      tab="payout"
      title="Accounts JV"
      help={
        <>
          <p>
            The <strong>Accounts JV</strong> page enables you to generate,
            cancel and export JVs. Click <strong>Generate JV</strong> to
            generate a fresh JV. If you make any changes to the Payroll after
            the JV is generated, you can click <strong>Cancel JV</strong> to
            cancel the JV. Once canceled, the <strong>Generate JV</strong>{" "}
            button displays again.
          </p>
          <p>
            Click <strong>Export JV</strong> to export the generated JV.
          </p>
          <p>
            Explore IndiaPay by <span className="text-[#3B5BDB]">Help-Doc</span>
            , watching <span className="text-[#3B5BDB]">How-to Videos</span> and{" "}
            <span className="text-[#3B5BDB]">FAQ</span>.
          </p>
        </>
      }
    >
      <div className="flex items-center justify-between pt-6 lg:w-[74%]">
        <span className="text-[12px] text-[#E8A33D]">(Not yet generated)</span>
        <button
          type="button"
          disabled
          title="JV generation is not available yet"
          className="rounded bg-[#3B5BDB] px-4 py-1.5 text-[12px] font-medium text-white opacity-60"
        >
          Generate JV
        </button>
      </div>
      <div className="text-[12px] text-[#5A6A7C]">Previous Attempts</div>
    </PayrollScreen>
  );
}
