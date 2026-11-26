import { generatePayslipPdfString } from "../apps/app/src/lib/payslip-pdf";
import { VICTOR_CHASEX_LOGO_BASE64 } from "../apps/app/src/lib/victor-chasex-logo-base64";
import fs from "fs";

const baseData = {
  companyName: "IndiaPay Technologies Pvt Ltd",
  companyAddress: "Prestige Tech Park, Marathahalli-Sarjapur Ring Rd, Bengaluru, Karnataka 560103",
  periodMonth: "2026-10",
  employeeName: "Aditi Sharma",
  employeeNumber: "IP-ENG-104",
  joiningDate: "15 Jan 2025",
  department: "Product Engineering",
  designation: "Lead Systems Architect",
  pan: "ABCDE1234F",
  bankName: "HDFC Bank",
  bankAccountNumber: "50100234567890",
  uan: "100904294021",
  pfNumber: "KN/BNG/0012345/000/0000001",
  effectiveWorkDays: 31,
  totalWorkingDays: 31,
  lopDays: 0,
  basicSalary: 60000,
  masterBasicSalary: 60000,
  allowances: [
    { name: "House Rent Allowance", amount: 24000 },
    { name: "Special Allowance", amount: 20000 },
  ],
  grossSalary: 104000,
  masterGrossSalary: 104000,
  customDeductions: [],
  totalCustomDeductions: 0,
  statutoryDeductions: [
    { name: "Provident Fund (PF)", amount: 1800 },
    { name: "Professional Tax (PT)", amount: 200 },
    { name: "Income Tax (TDS)", amount: 5000 },
  ],
  totalStatutoryDeductions: 7000,
  employerContributions: [
    { name: "PF Employer", amount: 1800 },
  ],
  totalEmployerContributions: 1800,
  totalDeductions: 7000,
  netSalary: 97000,
  netPayInWords: "Rupees Ninety Seven Thousand Only",
};

// 1. Generate payslip WITH digital signature enabled
const withSigData = {
  ...baseData,
  signatureEnabled: true,
  signatureUrl: "data:image/jpeg;base64," + VICTOR_CHASEX_LOGO_BASE64,
};
const pdfWithSig = generatePayslipPdfString(withSigData);
const bufWithSig = Buffer.from(pdfWithSig, "latin1");
const outWithSig = "C:/Users/nirma/.gemini/antigravity/brain/dfff8ff6-9284-4952-899a-e09c886e427e/test_payslip_with_signature.pdf";
fs.writeFileSync(outWithSig, bufWithSig);
console.log("PDF with signature generated:", bufWithSig.length, "bytes at", outWithSig);

// 2. Generate payslip WITHOUT signature (disabled)
const withoutSigData = {
  ...baseData,
  signatureEnabled: false,
};
const pdfWithoutSig = generatePayslipPdfString(withoutSigData);
const bufWithoutSig = Buffer.from(pdfWithoutSig, "latin1");
const outWithoutSig = "C:/Users/nirma/.gemini/antigravity/brain/dfff8ff6-9284-4952-899a-e09c886e427e/test_payslip_without_signature.pdf";
fs.writeFileSync(outWithoutSig, bufWithoutSig);
console.log("PDF without signature generated:", bufWithoutSig.length, "bytes at", outWithoutSig);

// 3. Verify PDF structure
console.log("With sig has /Im2:", pdfWithSig.includes("/Im2 Do") && pdfWithSig.includes("/Im2 9 0 R"));
console.log("Without sig has /Im2:", pdfWithoutSig.includes("/Im2 Do"));
