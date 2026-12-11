"use client";

import { useState } from "react";
import { HelpStrip } from "../../../_hr-kit/hr-kit";
import { useConfig } from "../../_parity/ui";
import { FieldRow, LogoUpload, SaveButton, inputCls } from "../../_ui";

export default function ServiceProviderPage() {
  const { value, set, save } = useConfig("settings.general.service-provider", {
    name: "",
    site: "",
  });
  const [logo, setLogo] = useState<File | null>(null);
  return (
    <>
      <HelpStrip
        explore={
          <>
            Explore the Service Provider page with{" "}
            <span className="text-sky-600">Help-Doc</span> and{" "}
            <span className="text-sky-600">FAQs</span>.
          </>
        }
      >
        <p>
          The Service Provider page enables you to specify the information of
          the service provider who provides the Payroll Outsourcing services to
          the organization.
        </p>
      </HelpStrip>
      <div className="space-y-4 py-2">
        <FieldRow label="Service Provider Name">
          <input
            aria-label="Service Provider Name"
            value={value.name}
            onChange={(e) => set({ ...value, name: e.target.value })}
            className={inputCls}
          />
        </FieldRow>
        <FieldRow label="Web Site">
          <input
            aria-label="Web Site"
            value={value.site}
            onChange={(e) => set({ ...value, site: e.target.value })}
            className={inputCls}
          />
        </FieldRow>
        <FieldRow label="Company Logo">
          <LogoUpload file={logo} onFile={setLogo} />
        </FieldRow>
      </div>
      <div className="pl-60">
        <SaveButton onSave={() => void save()} />
      </div>
    </>
  );
}
