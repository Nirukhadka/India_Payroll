"use client";

import { Building2 } from "lucide-react";
import { toast } from "sonner";
import { PayrollHeader } from "../../payroll-header";

export default function PayNowBankTransferPage() {
  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <PayrollHeader
        currentTab="payout"
        currentSubTitle="PayNow Bank Transfer"
      />
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-12">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Send employee payments directly from IndiaPay with PayNow
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Register your corporate bank account to initiate and track all
              payment transfers in one place.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              toast.info("Corporate bank onboarding is in sandbox mode.")
            }
            className="rounded-full bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8]"
          >
            Register Now
          </button>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-12 text-center space-y-2">
          <Building2 className="h-8 w-8 text-slate-300 mx-auto" />
          <div className="text-sm font-semibold text-slate-700">
            No bank connected yet
          </div>
          <p className="text-xs text-slate-400">
            Register your corporate bank account to start creating payment
            transfers.
          </p>
        </div>
      </div>
    </div>
  );
}
