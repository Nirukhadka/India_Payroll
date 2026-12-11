"use client";

import { Form138TdsDialog } from "@/components/form-138-tds-dialog";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useState } from "react";
import {
  Btn,
  DataTable,
  FilterSelect,
  HelpLinks,
  HelpStrip,
  PayrollPage,
  currentFy,
  fyOptions,
  useWs,
} from "../ui";

type Quarter = "Q1" | "Q2" | "Q3" | "Q4";
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export default function Form24QPage() {
  const ws = useWs();
  const [fy, setFy] = useState(currentFy());
  // Apr-Jun = Q1 ... Jan-Mar = Q4
  const [quarter, setQuarter] = useState<Quarter>(
    `Q${((Math.floor(new Date().getMonth() / 3) + 3) % 4) + 1}` as Quarter,
  );
  const [open, setOpen] = useState(false);
  const p = useQuery(
    api.form138Tds.previewQuarterlyTds,
    ws ? { workspaceId: ws, financialYear: fy, quarter } : "skip",
  );

  const rows = p
    ? [
        [
          p.formName,
          p.quarterLabel,
          p.tan || "---",
          p.totalDeductees,
          inr(p.totalGrossSalary),
          inr(p.totalTdsDeducted),
          p.totalChallans,
          inr(p.totalChallanTaxDeposited),
          <span
            key="s"
            className={p.reconciliationShortfall > 0 ? "text-[#E5484D]" : "text-emerald-700"}
          >
            {inr(p.reconciliationShortfall)}
          </span>,
        ],
      ]
    : [];

  return (
    <PayrollPage tab="admin" title="Form 138 (Form 24Q)">
      <HelpStrip>
        <p>
          The <b>Form 138 (Form 24Q)</b> page enables you to prepare the
          quarterly TDS return on salary. Select the Financial Year and Quarter,
          verify deductee details, record challans and generate the return file
          for upload.
        </p>
        <HelpLinks page="Form 24Q" />
      </HelpStrip>

      <div className="flex flex-wrap items-center gap-2">
        <FilterSelect label="Financial Year" value={fy} options={fyOptions()} onChange={setFy} />
        <FilterSelect
          label="Quarter"
          value={quarter}
          options={["Q1", "Q2", "Q3", "Q4"]}
          onChange={(v) => setQuarter(v as Quarter)}
        />
        <div className="ml-auto">
          <Btn primary onClick={() => setOpen(true)} disabled={!ws}>
            Open Quarterly Return
          </Btn>
        </div>
      </div>

      <DataTable
        loading={ws !== undefined && p === undefined}
        cols={[
          "Form",
          "Quarter",
          "TAN",
          "Deductees",
          "Gross Salary",
          "TDS Deducted",
          "Challans",
          "Tax Deposited",
          "Shortfall",
        ]}
        rows={rows}
      />

      {p && (p.errors.length > 0 || p.warnings.length > 0) && (
        <div className="space-y-1 rounded border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          {[...p.errors, ...p.warnings].map((m) => (
            <p key={String(m)}>{String(m)}</p>
          ))}
        </div>
      )}

      <Form138TdsDialog
        open={open}
        onOpenChange={setOpen}
        defaultQuarter={quarter}
        defaultFinancialYear={fy}
      />
    </PayrollPage>
  );
}
