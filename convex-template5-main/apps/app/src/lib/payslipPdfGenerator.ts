import { VICTOR_CHASEX_LOGO_BASE64 } from "./victor-chasex-logo-base64";

export interface PayslipPdfEmployeeData {
  companyName: string;
  companyAddress: string;
  documentTitle?: string;
  periodLabel: string; // e.g. "Nov 2026"
  name: string;
  designation: string;
  department: string;
  location: string;
  effectiveWorkDays: number;
  lopDays: number;
  employeeNo: string;
  bankName: string;
  bankAccountNo: string;
  panNumber: string;
  pfNo: string;
  pfUan: string;
  earnings: { label: string; master: number; amount: number }[];
  deductions: { label: string; amount: number }[];
  totalEarnings: number;
  totalDeductions: number;
  netPay: number;
}

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];
const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

function twoDigits(n: number): string {
  if (n < 20) return ONES[n] ?? "";
  return `${TENS[Math.floor(n / 10)] ?? ""}${n % 10 ? ` ${ONES[n % 10]}` : ""}`.trim();
}

function threeDigits(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  return `${h ? `${ONES[h]} Hundred` : ""}${h && r ? " " : ""}${r ? twoDigits(r) : ""}`.trim();
}

export function numberToIndianRupeesWords(amount: number): string {
  const n = Math.max(0, Math.round(amount));
  if (n === 0) return "(Rupees Zero Only)";
  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const rest = n % 1000;
  const parts: string[] = [];
  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (rest) parts.push(threeDigits(rest));
  return `(Rupees ${parts.join(" ")} Only)`;
}

function esc(text: string): string {
  return String(text ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function buildPageStream(d: PayslipPdfEmployeeData): string {
  const cmds: string[] = [];
  const L = 36;
  const R = 559;
  const W = R - L; // 523
  const MID = 310;
  const TOP = 800;

  // Outer border top & sides (we'll close bottom dynamically)
  // Logo block (top-left): official VICTOR CHASEX JPEG XObject
  cmds.push("q");
  cmds.push(`112 0 0 32 ${L + 8} ${TOP - 42} cm`);
  cmds.push("/Im1 Do");
  cmds.push("Q");

  // Centered Company Name & Address
  cmds.push(`BT /F2 13 Tf 255 ${TOP - 22} Td (${esc(d.companyName)}) Tj ET`);
  cmds.push(`BT /F1 7 Tf 195 ${TOP - 34} Td (${esc(d.companyAddress.slice(0, 85))}) Tj ET`);
  const headerTitle = d.documentTitle ?? `Payslip for the month of ${d.periodLabel}`;
  cmds.push(`BT /F2 10.5 Tf 225 ${TOP - 58} Td (${esc(headerTitle)}) Tj ET`);

  const empTop = TOP - 70;
  const empBottom = empTop - 92;
  cmds.push("0.6 w 0 0 0 RG");
  cmds.push(`${L} ${empTop} m ${R} ${empTop} l S`);
  cmds.push(`${MID} ${empTop} m ${MID} ${empBottom} l S`);
  cmds.push(`${L} ${empBottom} m ${R} ${empBottom} l S`);

  const leftRows: [string, string][] = [
    ["Name:", d.name],
    ["Designation:", d.designation],
    ["Department:", d.department],
    ["Location:", d.location],
    ["Effective Work Days:", String(d.effectiveWorkDays)],
    ["LOP:", String(d.lopDays)],
  ];
  const rightRows: [string, string][] = [
    ["Employee No:", d.employeeNo],
    ["Bank Name:", d.bankName],
    ["Bank Account No:", d.bankAccountNo],
    ["PAN Number:", d.panNumber],
    ["PF No:", d.pfNo],
    ["PF UAN:", d.pfUan],
  ];

  leftRows.forEach(([k, v], i) => {
    const y = empTop - 14 - i * 14;
    cmds.push(`BT /F1 8.5 Tf ${L + 6} ${y} Td (${esc(k)}) Tj ET`);
    cmds.push(`BT /F1 8.5 Tf ${L + 125} ${y} Td (${esc(v)}) Tj ET`);
  });
  rightRows.forEach(([k, v], i) => {
    const y = empTop - 14 - i * 14;
    cmds.push(`BT /F1 8.5 Tf ${MID + 6} ${y} Td (${esc(k)}) Tj ET`);
    cmds.push(`BT /F1 8.5 Tf ${MID + 115} ${y} Td (${esc(v)}) Tj ET`);
  });

  // Earnings & Deductions Header
  const tblHeaderTop = empBottom;
  const tblHeaderBot = tblHeaderTop - 18;
  cmds.push(`${L} ${tblHeaderBot} m ${R} ${tblHeaderBot} l S`);
  cmds.push(`${MID} ${tblHeaderTop} m ${MID} ${tblHeaderBot} l S`);
  cmds.push(`BT /F2 9 Tf ${L + 60} ${tblHeaderTop - 13} Td (Earnings) Tj ET`);
  cmds.push(`BT /F2 9 Tf ${MID - 95} ${tblHeaderTop - 13} Td (Master) Tj ET`);
  cmds.push(`BT /F2 9 Tf ${MID - 45} ${tblHeaderTop - 13} Td (Amount) Tj ET`);
  cmds.push(`BT /F2 9 Tf ${MID + 85} ${tblHeaderTop - 13} Td (Deductions) Tj ET`);
  cmds.push(`BT /F2 9 Tf ${R - 45} ${tblHeaderTop - 13} Td (Amount) Tj ET`);

  const rowCount = Math.max(d.earnings.length, d.deductions.length, 2);
  const rowsBot = tblHeaderBot - rowCount * 15 - 6;
  cmds.push(`${MID} ${tblHeaderBot} m ${MID} ${rowsBot} l S`);

  for (let i = 0; i < rowCount; i++) {
    const y = tblHeaderBot - 13 - i * 15;
    const e = d.earnings[i];
    if (e) {
      cmds.push(`BT /F1 8.5 Tf ${L + 6} ${y} Td (${esc(e.label)}) Tj ET`);
      cmds.push(`BT /F1 8.5 Tf ${MID - 85} ${y} Td (${esc(String(e.master))}) Tj ET`);
      cmds.push(`BT /F1 8.5 Tf ${MID - 40} ${y} Td (${esc(String(e.amount))}) Tj ET`);
    }
    const ded = d.deductions[i];
    if (ded) {
      cmds.push(`BT /F1 8.5 Tf ${MID + 6} ${y} Td (${esc(ded.label)}) Tj ET`);
      cmds.push(`BT /F1 8.5 Tf ${R - 40} ${y} Td (${esc(String(ded.amount))}) Tj ET`);
    }
  }

  // Totals row
  const totBot = rowsBot - 18;
  cmds.push(`${L} ${rowsBot} m ${R} ${rowsBot} l S`);
  cmds.push(`${MID} ${rowsBot} m ${MID} ${totBot} l S`);
  cmds.push(`${L} ${totBot} m ${R} ${totBot} l S`);
  cmds.push(`BT /F1 8.5 Tf ${L + 6} ${rowsBot - 13} Td (Total Earnings) Tj ET`);
  cmds.push(`BT /F1 8.5 Tf ${MID - 85} ${rowsBot - 13} Td (${esc(String(d.totalEarnings))}) Tj ET`);
  cmds.push(`BT /F1 8.5 Tf ${MID - 40} ${rowsBot - 13} Td (${esc(String(d.totalEarnings))}) Tj ET`);
  cmds.push(`BT /F1 8.5 Tf ${MID + 6} ${rowsBot - 13} Td (Total Deductions) Tj ET`);
  cmds.push(`BT /F1 8.5 Tf ${R - 40} ${rowsBot - 13} Td (${esc(String(d.totalDeductions))}) Tj ET`);

  // Net Pay section
  const netBot = totBot - 42;
  cmds.push(`BT /F1 8.5 Tf ${L + 6} ${totBot - 14} Td (Net Pay for the Month) Tj ET`);
  cmds.push(`BT /F2 9.5 Tf ${MID - 40} ${totBot - 14} Td (${esc(String(d.netPay))}) Tj ET`);
  cmds.push(`BT /F3 8.5 Tf ${L + 6} ${totBot - 32} Td (${esc(numberToIndianRupeesWords(d.netPay))}) Tj ET`);

  // Outer rectangle
  cmds.push(`${L} ${netBot} ${W} ${TOP - netBot} re S`);

  // Footer
  cmds.push(`BT /F1 8.5 Tf 175 ${netBot - 15} Td (This is a system generated payslip and does not require signature.) Tj ET`);

  return cmds.join("\n");
}

export function generatePayslipPdfBytes(
  payslips: PayslipPdfEmployeeData[],
): Uint8Array {
  const enc = new TextEncoder();
  const logoRaw = atob(VICTOR_CHASEX_LOGO_BASE64);
  const logoBytes = new Uint8Array(logoRaw.length);
  for (let i = 0; i < logoRaw.length; i++) {
    logoBytes[i] = logoRaw.charCodeAt(i);
  }

  const objects: Uint8Array[] = [];
  // 1: Catalog, 2: Pages, 3: F1 Times-Roman, 4: F2 Times-Bold, 5: F3 Times-Italic, 6: Im1 JPEG
  objects.push(enc.encode("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n"));
  const pageObjIds: number[] = [];
  let nextId = 7;
  const pageEntries: Uint8Array[] = [];

  for (const ps of payslips) {
    const pageId = nextId++;
    const contentId = nextId++;
    pageObjIds.push(pageId);
    const stream = buildPageStream(ps);
    pageEntries.push(
      enc.encode(
        `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${contentId} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> /XObject << /Im1 6 0 R >> >> >>\nendobj\n`,
      ),
      enc.encode(
        `${contentId} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`,
      ),
    );
  }

  objects.push(
    enc.encode(
      `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageObjIds.length} >>\nendobj\n`,
    ),
  );
  objects.push(
    enc.encode("3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman >>\nendobj\n"),
  );
  objects.push(
    enc.encode("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold >>\nendobj\n"),
  );
  objects.push(
    enc.encode("5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Times-Italic >>\nendobj\n"),
  );

  const imHeader = enc.encode(
    `6 0 obj\n<< /Type /XObject /Subtype /Image /Width 723 /Height 211 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logoBytes.length} >>\nstream\n`,
  );
  const imFooter = enc.encode("\nendstream\nendobj\n");
  const imObj = new Uint8Array(imHeader.length + logoBytes.length + imFooter.length);
  imObj.set(imHeader, 0);
  imObj.set(logoBytes, imHeader.length);
  imObj.set(imFooter, imHeader.length + logoBytes.length);
  objects.push(imObj);

  objects.push(...pageEntries);

  const header = enc.encode("%PDF-1.4\n");
  const offsets: number[] = [0];
  let totalLen = header.length;
  for (const obj of objects) {
    offsets.push(totalLen);
    totalLen += obj.length;
  }

  const xrefStart = totalLen;
  let xrefStr = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    xrefStr += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  xrefStr += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  const trailer = enc.encode(xrefStr);

  const result = new Uint8Array(totalLen + trailer.length);
  let pos = 0;
  result.set(header, pos);
  pos += header.length;
  for (const obj of objects) {
    result.set(obj, pos);
    pos += obj.length;
  }
  result.set(trailer, pos);
  return result;
}
