"use client";

import { Landmark } from "lucide-react";
import { PayrollScreen } from "../../_shared/payroll-screen";

// No PayNow / corporate-bank integration exists: greytHR's unregistered state.
export default function PayNowPage() {
  return (
    <PayrollScreen tab="payout" title="PayNow Bank Transfer">
      <div className="flex items-center justify-between rounded border border-[#E4E7EC] bg-gradient-to-r from-[#F3F0FF] via-white to-[#EEF8FD] px-4 py-3">
        <div className="flex items-center gap-3">
          <Landmark className="h-7 w-7 text-[#5B6CD9]" />
          <div>
            <div className="text-[14px] font-semibold text-[#1F2A44]">
              Send employee payments directly from IndiaPay with PayNow
            </div>
            <div className="text-[12px] text-[#5A6A7C]">
              Register your corporate bank account to initiate and track all
              payment transfers in one place.{" "}
              <span className="font-medium text-[#3B5BDB]">
                Learn How it Works
              </span>
            </div>
          </div>
        </div>
        <button
          type="button"
          disabled
          title="PayNow bank registration is not available yet"
          className="rounded-full bg-[#3B5BDB] px-4 py-1.5 text-[12px] font-medium text-white opacity-60"
        >
          Register Now
        </button>
      </div>
      <div className="flex flex-col items-center py-10 text-center">
        <Landmark className="mb-4 h-20 w-20 text-[#C9B8F5]" strokeWidth={1} />
        <div className="text-[14px] font-semibold text-[#1F2A44]">
          No bank connected yet
        </div>
        <div className="mt-1 text-[12px] text-[#8A96A8]">
          Register your corporate bank account to start creating payment
          transfers.
        </div>
      </div>
    </PayrollScreen>
  );
}
