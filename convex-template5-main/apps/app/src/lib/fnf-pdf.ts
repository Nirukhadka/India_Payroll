export interface FnfStatementPdfData {
  workspaceName: string;
  employeeName: string;
  employeeIdNumber: string;
  department: string;
  designation: string;
  joiningDate?: string;
  leavingDate: string;
  settlementDate?: string;
  reasonForLeaving: string;
  clearanceStatus: string;
  serviceTenureYears: number;
  lastDrawnBasicSalary: number;
  exitMonthSalaryPayable: number;
  leaveEncashmentAmount: number;
  earnedLeaveDaysBalance: number;
  gratuityAmount: number;
  approvedIncentivesAmount?: number;
  bonusOrExGratia: number;
  employerNoticeCompensation?: number;
  reimbursementsPayable?: number;
  otherPayableAmount?: number;
  grossPayable: number;
  noticePayDeduction: number;
  noticePeriodShortfallDays: number;
  outstandingLoanRecovery: number;
  statutoryDeductionsTotal?: number;
  statutoryBreakdown?: Array<{ name: string; amount: number }>;
  otherDeductions: number;
  totalDeductions: number;
  netSettlementPayable: number;
  regularPayrollAlreadyPaidGross?: number;
  paymentMode?: string;
  paymentReference?: string;
}

const fmtInr = (n: number) => `Rs. ${Math.round(n).toLocaleString("en-IN")}`;

function escapePdfText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/[^\x20-\x7E]/g, " ");
}

function buildSimplePdfBytes(lines: string[]): Uint8Array {
  const contentOps: string[] = ["BT", "/F1 10 Tf", "40 800 Td", "14 TL"];
  lines.forEach((line, idx) => {
    const escaped = escapePdfText(line);
    if (idx === 0) {
      contentOps.push(`/F2 14 Tf (${escaped}) Tj /F1 10 Tf`);
    } else {
      contentOps.push(`T* (${escaped}) Tj`);
    }
  });
  contentOps.push("ET");
  const streamContent = contentOps.join("\n");

  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    "6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new TextEncoder().encode(pdf);
}

export function downloadFnfStatementPdf(data: FnfStatementPdfData) {
  const lines: string[] = [
    `${data.workspaceName} - Full & Final Settlement Statement`,
    `Status: ${data.clearanceStatus} | Settlement Date: ${data.settlementDate ?? data.leavingDate}`,
    "--------------------------------------------------------------------------",
    `Employee: ${data.employeeName} (${data.employeeIdNumber})`,
    `Department: ${data.department} | Designation: ${data.designation}`,
    `Joining Date: ${data.joiningDate ?? "-"} | Last Working Day: ${data.leavingDate}`,
    `Service Tenure: ${data.serviceTenureYears} yrs | Reason: ${data.reasonForLeaving}`,
    "--------------------------------------------------------------------------",
    "EARNINGS:",
    `  Exit Month Unpaid Salary: ${fmtInr(data.exitMonthSalaryPayable)}`,
    `  Leave Encashment (${data.earnedLeaveDaysBalance} days): ${fmtInr(data.leaveEncashmentAmount)}`,
    `  Gratuity: ${fmtInr(data.gratuityAmount)}`,
    `  Approved Unpaid Incentives: ${fmtInr(data.approvedIncentivesAmount ?? 0)}`,
    `  Bonus / Ex-Gratia: ${fmtInr(data.bonusOrExGratia)}`,
    `  Employer Notice Compensation: ${fmtInr(data.employerNoticeCompensation ?? 0)}`,
    `  Approved Reimbursements: ${fmtInr(data.reimbursementsPayable ?? 0)}`,
    `  Other Payables: ${fmtInr(data.otherPayableAmount ?? 0)}`,
    `TOTAL GROSS PAYABLE: ${fmtInr(data.grossPayable)}`,
    "--------------------------------------------------------------------------",
    "DEDUCTIONS:",
    `  Notice Period Recovery (${data.noticePeriodShortfallDays} days): ${fmtInr(data.noticePayDeduction)}`,
    `  Outstanding Loan Recovery: ${fmtInr(data.outstandingLoanRecovery)}`,
    ...(data.statutoryBreakdown && data.statutoryBreakdown.length > 0
      ? data.statutoryBreakdown.map((s) => `  ${s.name}: ${fmtInr(s.amount)}`)
      : [
          `  Statutory Deductions: ${fmtInr(data.statutoryDeductionsTotal ?? 0)}`,
        ]),
    `  Other Deductions: ${fmtInr(data.otherDeductions)}`,
    `TOTAL DEDUCTIONS: ${fmtInr(data.totalDeductions)}`,
    "--------------------------------------------------------------------------",
    `NET SETTLEMENT PAYABLE: ${fmtInr(data.netSettlementPayable)}`,
  ];

  if ((data.regularPayrollAlreadyPaidGross ?? 0) > 0) {
    lines.push(
      `Reconciliation: Regular payroll already paid ${fmtInr(data.regularPayrollAlreadyPaidGross ?? 0)} for exit month.`,
    );
  }
  if (data.paymentReference) {
    lines.push(
      `Payment Recorded: ${data.paymentMode ?? "Bank Transfer"} | Ref: ${data.paymentReference}`,
    );
  }

  const bytes = buildSimplePdfBytes(lines);
  const blob = new Blob([bytes.buffer as ArrayBuffer], {
    type: "application/pdf",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const safeName = data.employeeName.replace(/[^a-zA-Z0-9_-]/g, "_");
  a.href = url;
  a.download = `FnF_Settlement_${safeName}_${data.leavingDate}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
