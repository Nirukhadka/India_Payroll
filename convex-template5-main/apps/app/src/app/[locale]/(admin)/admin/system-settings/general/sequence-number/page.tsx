"use client";

import { HelpStrip } from "../../../_hr-kit/hr-kit";
import { RecordTable } from "../../_parity/record-table";

export default function SequenceNumberPage() {
  return (
    <>
      <HelpStrip>
        <p>
          The Sequence Number page enables you to create new number series and
          manage the existing number series in the application. These number
          series are used to generate serial numbers in various formats. Typical
          examples are serial numbers for employee letters, final settlements,
          etc.
        </p>
      </HelpStrip>
      <RecordTable
        kind="settings.general.sequence-number"
        cols={[
          { key: "name", label: "Name" },
          { key: "type", label: "Type" },
          { key: "key", label: "Key" },
          { key: "format", label: "Format" },
          { key: "index", label: "Current Index" },
        ]}
      />
    </>
  );
}
