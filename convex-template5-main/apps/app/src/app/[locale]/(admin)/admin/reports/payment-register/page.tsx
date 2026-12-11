"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { ReportsHeader } from "../reports-header";

function formatInr(n: number) {
  return n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function PaymentRegisterPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;

  const [periodMonth, setPeriodMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [paymentMode, setPaymentMode] = useState("ALL");
  const [groupBy, setGroupBy] = useState("Location");
  const [includePastEmployees, setIncludePastEmployees] = useState(false);
  const [outputType, setOutputType] = useState<"HTML" | "PDF">("PDF");
  const [generated, setGenerated] = useState(false);

  const data = useQuery(
    api.reports.getPaymentRegister,
    generated && workspaceId && paymentDate && paymentMode && groupBy
      ? { workspaceId, periodMonth, paymentDate, paymentMode, groupBy, includePastEmployees }
      : "skip",
  );


  const handleExportPdf = () => {
    if (!data) return;
    const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const pad = (s: string, len: number, right = false) => {
      const str = String(s ?? "").slice(0, len);
      return right ? str.padStart(len, " ") : str.padEnd(len, " ");
    };
    const fmt = (n: number) => Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const formatMonthName = (ym: string) => {
      const [y, m] = ym.split("-").map(Number);
      if (!y || !m) return ym;
      return new Date(y, m - 1, 1).toLocaleString("en-US", { month: "long", year: "numeric" });
    };

    const bodyLines: string[] = [];
    for (const grp of data.groups) {
      bodyLines.push(`${data.groupBy.toUpperCase()} : ${grp.groupName}`);
      for (const r of grp.rows) {
        bodyLines.push(
          `${pad(String(r.srNo), 5)} ${pad(r.code, 12)} ${pad(r.name, 22)} ${pad("BASIC+HRA", 14)} ${pad(fmt(r.rate), 11, true)} ${pad(fmt(r.earned), 11, true)} ${pad(fmt(r.arrears), 9, true)} ${pad("PROF TAX", 12)} ${pad(fmt(r.dedAmt), 10, true)} ${pad(fmt(r.netPay), 11, true)} ${pad(r.payMode, 14)}`
        );
        if (r.designation && r.designation !== "-") {
          bodyLines.push(`                   ${pad(r.designation, 22)}`);
        }
      }
      bodyLines.push(
        `${pad("TOTAL", 56)} ${pad(fmt(grp.totals.rate), 11, true)} ${pad(fmt(grp.totals.earned), 11, true)} ${pad(fmt(grp.totals.arrears), 9, true)} ${pad("", 12)} ${pad(fmt(grp.totals.dedAmt), 10, true)} ${pad(fmt(grp.totals.netPay), 11, true)}`
      );
      bodyLines.push(
        `${pad(`${grp.groupName.toUpperCase()} GRAND TOTAL`, 56)} ${pad(fmt(grp.totals.rate), 11, true)} ${pad(fmt(grp.totals.earned), 11, true)} ${pad(fmt(grp.totals.arrears), 9, true)} ${pad("", 12)} ${pad(fmt(grp.totals.dedAmt), 10, true)} ${pad(fmt(grp.totals.netPay), 11, true)}`
      );
      bodyLines.push("");
    }
    bodyLines.push(
      `${pad("GRAND TOTAL:", 56)} ${pad(fmt(data.grandTotal.rate), 11, true)} ${pad(fmt(data.grandTotal.earned), 11, true)} ${pad(fmt(data.grandTotal.arrears), 9, true)} ${pad("", 12)} ${pad(fmt(data.grandTotal.dedAmt), 10, true)} ${pad(fmt(data.grandTotal.netPay), 11, true)}`
    );
    bodyLines.push(`MALE:   ${Number(data.genderSummary.male).toFixed(2)}`);
    bodyLines.push(`FEMALE: ${Number(data.genderSummary.female).toFixed(2)}`);
    bodyLines.push(`TOTAL:  ${Number(data.genderSummary.total).toFixed(2)}`);

    const rowsPerPage = 26;
    const pages: string[][] = [];
    for (let i = 0; i < bodyLines.length; i += rowsPerPage) {
      pages.push(bodyLines.slice(i, i + rowsPerPage));
    }
    if (pages.length === 0) pages.push(["No records found."]);

    const totalPages = pages.length;
    const colHeader = `${pad("SrNo.", 5)} ${pad("Code", 12)} ${pad("Associate Name", 22)} ${pad("Allowance", 14)} ${pad("Rate", 11, true)} ${pad("Earned", 11, true)} ${pad("Arrears", 9, true)} ${pad("Deduction", 12)} ${pad("DedAmt", 10, true)} ${pad("Net Pay", 11, true)} ${pad("Signature / PayMode", 19)}`;
    const divider = "-".repeat(146);

    const objects: string[] = [];
    objects.push("1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj");
    const pageObjIds: number[] = [];
    const nextObjStart = 4;
    for (let p = 0; p < totalPages; p++) {
      pageObjIds.push(nextObjStart + p * 2);
    }
    objects.push(`2 0 obj << /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${totalPages} >> endobj`);
    objects.push("3 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Courier >> endobj");

    for (let p = 0; p < totalPages; p++) {
      const pageId = nextObjStart + p * 2;
      const contentId = pageId + 1;
      const pageLines = [
        `                                                  ${data.companyName}`,
        `                                                FORM II SEE RULE 27(1)`,
        `                                    Payment Register For the Month Of ${formatMonthName(data.periodMonth)}`,
        `Payment Date: ${data.paymentDate}                          DEPARTMENT : WAGES`,
        divider,
        colHeader,
        divider,
        ...(pages[p] ?? []),
        divider,
        `                                                                                                                       Page ${p + 1} of ${totalPages}`,
      ];
      const stream = "BT /F1 8 Tf 24 575 Td 12 TL " + pageLines.map((l, i) => `${i === 0 ? "" : "T* "}(${esc(l)}) Tj`).join(" ") + " ET";
      objects.push(`${pageId} 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 792 612] /Contents ${contentId} 0 R /Resources << /Font << /F1 3 0 R >> >> >> endobj`);
      objects.push(`${contentId} 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj`);
    }

    let pdf = "%PDF-1.4\n";
    const offsets: number[] = [];
    for (const obj of objects) {
      offsets.push(pdf.length);
      pdf += obj + "\n";
    }
    const xrefPos = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (const off of offsets) {
      pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
    }
    pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

    const blob = new Blob([pdf], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Payment Register.pdf";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Payment Register.pdf");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-xs text-slate-800">
      <ReportsHeader />
      <div className="mx-auto max-w-6xl space-y-6 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <h1 className="text-base font-bold text-slate-900">Payment Register</h1>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label className="block font-medium text-slate-600 mb-1">Payroll Month</label>
              <input
                type="month"
                value={periodMonth}
                onChange={(e) => setPeriodMonth(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">
                Payment Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">
                Payment Mode <span className="text-rose-500">*</span>
              </label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5"
              >
                <option value="ALL">ALL</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cash">Cash</option>
                <option value="Cheque">Cheque</option>
                <option value="Demand Draft">Demand Draft</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">
                Group By <span className="text-rose-500">*</span>
              </label>
              <select
                value={groupBy}
                onChange={(e) => setGroupBy(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5"
              >
                <option value="Division">Division</option>
                <option value="Cost Center">Cost Center</option>
                <option value="Grade">Grade</option>
                <option value="Designation">Designation</option>
                <option value="Location">Location</option>
                <option value="Department">Department</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={includePastEmployees}
                onChange={(e) => setIncludePastEmployees(e.target.checked)}
              />
              <span>Include employees who have left the organization</span>
            </label>

            <div className="flex items-center gap-2">
              <select
                value={outputType}
                onChange={(e) => setOutputType(e.target.value as "HTML" | "PDF")}
                className="rounded border border-slate-300 px-2.5 py-1.5"
              >
                <option value="HTML">HTML</option>
                <option value="PDF">PDF (.pdf)</option>
              </select>
              <button
                type="button"
                onClick={() => setGenerated(true)}
                className="rounded bg-[#2d5be3] px-4 py-1.5 font-medium text-white hover:bg-blue-700"
              >
                Generate
              </button>

              {data && (
                <button
                  type="button"
                  onClick={handleExportPdf}
                  className="rounded border border-slate-300 bg-white px-4 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                >
                  Download PDF (.pdf)
                </button>
              )}
            </div>
          </div>
        </div>

        {generated && data && (
          <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="text-sm font-bold text-slate-900">{data.companyName}</div>
                <div className="text-slate-600">
                  Payment Register For the Month Of {data.periodMonth} (Payment Date: {data.paymentDate})
                </div>
              </div>
              <div className="font-semibold text-slate-700">FORM II SEE RULE 27(1)</div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead className="bg-slate-50 border-y border-slate-200 text-slate-700">
                  <tr>
                    <th className="p-2">SrNo.</th>
                    <th className="p-2">Code</th>
                    <th className="p-2">Associate Name</th>
                    <th className="p-2">Designation / DOJ</th>
                    <th className="p-2 text-right">Rate</th>
                    <th className="p-2 text-right">Earned</th>
                    <th className="p-2 text-right">Arrears</th>
                    <th className="p-2 text-right">DedAmt</th>
                    <th className="p-2 text-right">Net Pay</th>
                    <th className="p-2">Signature / PayMode</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.groups.map((grp) => (
                    <>
                      <tr key={`hdr-${grp.groupName}`} className="bg-slate-100/70 font-semibold">
                        <td colSpan={10} className="p-2">
                          {data.groupBy} : {grp.groupName}
                        </td>
                      </tr>
                      {grp.rows.map((r) => (
                        <tr key={`${grp.groupName}-${r.srNo}`}>
                          <td className="p-2">{r.srNo}</td>
                          <td className="p-2">{r.code}</td>
                          <td className="p-2 font-medium">{r.name}</td>
                          <td className="p-2">
                            {r.designation} / {r.dateOfJoining}
                          </td>
                          <td className="p-2 text-right">₹{formatInr(r.rate)}</td>
                          <td className="p-2 text-right">₹{formatInr(r.earned)}</td>
                          <td className="p-2 text-right">₹{formatInr(r.arrears)}</td>
                          <td className="p-2 text-right">₹{formatInr(r.dedAmt)}</td>
                          <td className="p-2 text-right font-semibold">₹{formatInr(r.netPay)}</td>
                          <td className="p-2">{r.payMode}</td>
                        </tr>
                      ))}
                      <tr key={`tot-${grp.groupName}`} className="bg-slate-50 font-semibold">
                        <td colSpan={4} className="p-2">
                          {grp.groupName} Total
                        </td>
                        <td className="p-2 text-right">₹{formatInr(grp.totals.rate)}</td>
                        <td className="p-2 text-right">₹{formatInr(grp.totals.earned)}</td>
                        <td className="p-2 text-right">₹{formatInr(grp.totals.arrears)}</td>
                        <td className="p-2 text-right">₹{formatInr(grp.totals.dedAmt)}</td>
                        <td className="p-2 text-right">₹{formatInr(grp.totals.netPay)}</td>
                        <td className="p-2" />
                      </tr>
                    </>
                  ))}
                  <tr className="border-t-2 border-slate-300 bg-slate-100 font-bold">
                    <td colSpan={4} className="p-2">
                      Grand Total
                    </td>
                    <td className="p-2 text-right">₹{formatInr(data.grandTotal.rate)}</td>
                    <td className="p-2 text-right">₹{formatInr(data.grandTotal.earned)}</td>
                    <td className="p-2 text-right">₹{formatInr(data.grandTotal.arrears)}</td>
                    <td className="p-2 text-right">₹{formatInr(data.grandTotal.dedAmt)}</td>
                    <td className="p-2 text-right">₹{formatInr(data.grandTotal.netPay)}</td>
                    <td className="p-2" />
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="flex gap-6 border-t border-slate-200 pt-3 text-xs font-medium text-slate-700">
              <span>MALE: {data.genderSummary.male}</span>
              <span>FEMALE: {data.genderSummary.female}</span>
              <span>OTHER: {data.genderSummary.other}</span>
              <span>TOTAL: {data.genderSummary.total}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
