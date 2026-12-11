"use client";

import {
  ConfigForm,
  LocalSave,
  SettingsScreen,
  card,
  field,
} from "../../_parity/ui";

export default function PageLayoutsPage() {
  return (
    <SettingsScreen
      title="Page Layouts"
      help={
        <>
          The <b>Page Layouts</b> page enables you to customize the payslips as
          per your company policies. Using the page you can also customize the
          payslips&apos; header and footer.
        </>
      }
    >
      <div className="flex gap-4">
        <ConfigForm
          configKey="settings.misc.page-layouts"
          className="flex-1 space-y-3"
        >
          <div>
            <p className="mb-1 text-xs text-[#6B7A90]">Page</p>
            <select aria-label="Page" className={`${field} w-56`}>
              <option>---select----</option>
              <option>Payslip</option>
              <option>Reimbursement Payslip</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-1 rounded bg-[#F3EEFB] p-2">
            <div className="h-6 rounded border border-[#9CCB8A] bg-[#BFE3B0]" />
            <div className="h-6 rounded border border-[#9CCB8A] bg-[#BFE3B0]" />
          </div>
          <div className="text-center">
            <LocalSave />
          </div>
        </ConfigForm>
        <div className={`${card} w-60 p-3 text-xs`}>
          <p className="font-semibold">Fields</p>
          <p className="mt-3 text-[#6B7A90]">No more fields available...</p>
        </div>
      </div>
    </SettingsScreen>
  );
}
