import { describe, expect, test } from "bun:test";
import { generatePayslipPdfBytes } from "./payslipPdfGenerator";

const WORKFLOWS = [
  { mode: "payslip", title: "Payslip", period: "2026-11" },
  { mode: "ctc-payslip", title: "CTC Payslip", period: "2026-11" },
  { mode: "reimb-payslip", title: "Reimbursement Payslip", period: "2026-11" },
  { mode: "ytd-summary", title: "YTD Summary", period: "2026 - 2027" },
  { mode: "pf-statement", title: "PF YTD Statement", period: "2026 - 2027" },
  { mode: "reimb-statement", title: "Reimbursement Statement", period: "2026-11" },
  { mode: "loan-statement", title: "Loan Statement", period: "2026-11" },
  { mode: "it-statement", title: "IT Statement", period: "2026 - 2027" },
  { mode: "it-declaration", title: "IT Declaration", period: "2026 - 2027" },
  { mode: "fbp-declaration", title: "FBP Declaration", period: "2026 - 2027" },
];

describe("Published Info PDF Generator — All 10 Workflows", () => {
  for (const wf of WORKFLOWS) {
    test(`generates valid PDF with workflow-specific title for ${wf.title}`, () => {
      const docTitle = `${wf.title} — ${wf.period}`;
      const bytes = generatePayslipPdfBytes([
        {
          companyName: "IndiaPay Enterprise Private Limited",
          companyAddress: "HSR LAYOUT, BENGALURU",
          documentTitle: docTitle,
          periodLabel: wf.period,
          name: "Test Employee",
          designation: "Engineer",
          department: "Engineering",
          location: "Bengaluru",
          effectiveWorkDays: 30,
          lopDays: 0,
          employeeNo: "EMP-999",
          bankName: "HDFC Bank",
          bankAccountNo: "XXXX1234",
          panNumber: "ABCDE1234F",
          pfNo: "PF-001",
          pfUan: "100000000001",
          earnings: [{ label: "GROSS EARNINGS", master: 50000, amount: 50000 }],
          deductions: [{ label: "TOTAL DEDUCTIONS", amount: 5000 }],
          totalEarnings: 50000,
          totalDeductions: 5000,
          netPay: 45000,
        },
      ]);

      const text = new TextDecoder("latin1").decode(bytes);
      expect(text.startsWith("%PDF-1.")).toBe(true);
      expect(text).toContain(wf.title);
      expect(text).toContain("Test Employee");
      expect(text).toContain("EMP-999");
      expect(text).toContain("50000");
    });
  }
});
