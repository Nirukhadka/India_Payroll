import { generatePayslipPdfString } from "../apps/app/src/lib/payslip-pdf";
import fs from "fs";

const testData = {
  companyName: "IndiaPay Technologies Pvt Ltd",
  companyAddress: "Prestige Tech Park, Marathahalli-Sarjapur Ring Rd, Bengaluru, Karnataka 560103",
  companyLogoUrl: "/logo.png",
  payslipTitle: "Payslip for the month of October 2026",
  periodFormatted: "Oct 2026",
  employeeName: "Dev User",
  employeeNumber: "EMP-0002",
  dateOfJoining: "01 Jan 2025",
  department: "Engineering",
  designation: "Senior Software Engineer",
  pan: "ABCDE1234F",
  bankName: "HDFC Bank",
  bankAccountNumber: "50100234567890",
  uan: "100904294021",
  pfNumber: "KN/BNG/0012345/000/0000001",
  esiNumber: "N/A",
  daysInMonth: 31,
  effectiveWorkDays: 31,
  lopDays: 0,
  basicSalary: 50000,
  masterBasicSalary: 50000,
  allowances: [
    { name: "House Rent Allowance", amount: 20000 },
    { name: "Special Allowance", amount: 15000 },
  ],
  grossSalary: 85000,
  masterGrossSalary: 85000,
  statutoryDeductions: [
    { name: "Provident Fund (PF)", amount: 1800 },
    { name: "Professional Tax (PT)", amount: 200 },
  ],
  totalStatutoryDeductions: 2000,
  employerContributions: [
    { name: "PF Employer", amount: 1800 },
  ],
  totalEmployerContributions: 1800,
  totalDeductions: 2000,
  netSalary: 83000,
  netPayInWords: "Eighty Three Thousand Rupees Only",
};

const pdfString = generatePayslipPdfString(testData);
const buffer = Buffer.from(pdfString, "latin1");
const outPath = "C:/Users/nirma/.gemini/antigravity/brain/dfff8ff6-9284-4952-899a-e09c886e427e/auth_evidence/test_payslip_dev.pdf";
fs.writeFileSync(outPath, buffer);
console.log("PDF written successfully. Size:", buffer.length, "bytes at", outPath);

