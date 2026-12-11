import ExcelJS from "exceljs";

/**
 * Statutory Excel & Delimited Text File Generator for:
 * 1. ESI Monthly Report Upload Format (Excel)
 * 2. PF ECR Format (Excel)
 * 3. PF ECR Format (TXT)
 */

/**
 * Neutralizes spreadsheet formula injection (CSV/XLSX) for untrusted string cells
 * beginning with =, +, -, @, tab, or carriage return without altering numbers.
 */
export function sanitizeSpreadsheetCell<T extends string | number>(value: T): T {
  if (typeof value !== "string") return value;
  if (/^[=+\-@\t\r]/.test(value)) {
    return `'${value}` as T;
  }
  return value;
}

function triggerBlobDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 1000);
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. ESI MONTHLY REPORT UPLOAD FORMAT (EXCEL)
// Matches reference: "ESI Monthly Report Upload Format.xls"
// ─────────────────────────────────────────────────────────────────────────────

export interface EsiUploadExcelRow {
  insuranceNo: string;
  name: string;
  daysWorked: number;
  totalMonthlyWages: number;
  reasonCode?: string;
  lastWorkingDay?: string;
}

export function generateEsiMonthlyUploadWorkbook(
  records: EsiUploadExcelRow[],
  isDraft = false,
): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Sheet1");

  const headers = [
    "IP Number(10Digits)",
    "IP Name( Only alphabets and space )",
    "No of Days for which wages paid/payable during the month",
    "Total Monthly Wages",
    "Reason Code for Zero workings days(numeric only; provide 0 for all other reasons- Click on the link for reference)",
    "Last Working Day( Format DD/MM/YYYY  or DD-MM-YYYY)",
  ];

  ws.addRow(headers);

  for (const r of records) {
    ws.addRow([
      sanitizeSpreadsheetCell(r.insuranceNo),
      sanitizeSpreadsheetCell(r.name.replace(/[^a-zA-Z\s]/g, "").trim()),
      r.daysWorked,
      r.totalMonthlyWages,
      sanitizeSpreadsheetCell(r.reasonCode || (r.daysWorked === 0 ? "1" : "0")),
      sanitizeSpreadsheetCell(r.lastWorkingDay || ""),
    ]);
  }

  if (isDraft) {
    ws.addRow([
      "DRAFT PREVIEW ONLY - NOT FOR OFFICIAL STATUTORY SUBMISSION",
      "",
      "",
      "",
      "",
      "",
    ]);
  }

  ws.columns = [
    { width: 22 },
    { width: 35 },
    { width: 25 },
    { width: 20 },
    { width: 30 },
    { width: 25 },
  ];

  return wb;
}

export async function downloadEsiMonthlyUploadExcel(
  records: EsiUploadExcelRow[],
  periodMonth: string,
  isDraft = false,
) {
  const wb = generateEsiMonthlyUploadWorkbook(records, isDraft);
  const excelBuffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([excelBuffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const draftSuffix = isDraft ? "_DRAFT_PREVIEW" : "";
  triggerBlobDownload(
    blob,
    `ESI_Monthly_Report_Upload_Format_${periodMonth}${draftSuffix}.xlsx`,
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. PF ECR FORMAT (EXCEL)
// Matches reference: "PF - ECR Format - VC.xls"
// ─────────────────────────────────────────────────────────────────────────────

export interface PfEcrExcelRow {
  slNo: number;
  employeeNo: string;
  uan: string;
  name: string;
  grossWages: number;
  epfWages: number;
  epsWages: number;
  edliWages: number;
  epfContribution?: number;
  epsContribution?: number;
  epfEpsDiff?: number;
  eeShare?: number;
  epsShare?: number;
  erShare?: number;
  ncpDays: number;
  refundOfAdvances: number;
}

export function generatePfEcrWorkbook(
  companyName: string,
  companyAddress: string,
  records: PfEcrExcelRow[],
  isDraft = false,
): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("PF ECR");

  ws.addRow([sanitizeSpreadsheetCell(companyName)]);
  ws.addRow([sanitizeSpreadsheetCell(companyAddress)]);
  ws.addRow([
    isDraft
      ? "PF ECR Statement (DRAFT PREVIEW - NOT FOR OFFICIAL SUBMISSION)"
      : "PF ECR Statement",
  ]);
  ws.addRow([]);

  const headers = [
    "Sl. No.",
    "Employee No",
    "UAN",
    "Name",
    "Gross Wages",
    "EPF Wages",
    "EPS Wages",
    "EDLI Wages",
    "EPF Contribution",
    "EPS Contribution",
    "EPF-EPS Diff",
    "NCP Days",
    "Refund of Advances",
  ];
  ws.addRow(headers);

  for (const r of records) {
    ws.addRow([
      r.slNo,
      sanitizeSpreadsheetCell(r.employeeNo),
      sanitizeSpreadsheetCell(r.uan),
      sanitizeSpreadsheetCell(r.name),
      r.grossWages,
      r.epfWages,
      r.epsWages,
      r.edliWages,
      r.epfContribution ?? r.eeShare ?? 0,
      r.epsContribution ?? r.epsShare ?? 0,
      r.epfEpsDiff ?? r.erShare ?? 0,
      r.ncpDays,
      r.refundOfAdvances,
    ]);
  }

  ws.columns = [
    { width: 8 },
    { width: 15 },
    { width: 16 },
    { width: 28 },
    { width: 14 },
    { width: 14 },
    { width: 14 },
    { width: 14 },
    { width: 16 },
    { width: 16 },
    { width: 14 },
    { width: 10 },
    { width: 18 },
  ];

  return wb;
}

export async function downloadPfEcrExcel(
  companyName: string,
  companyAddress: string,
  records: PfEcrExcelRow[],
  periodMonth: string,
  isDraft = false,
) {
  const wb = generatePfEcrWorkbook(
    companyName,
    companyAddress,
    records,
    isDraft,
  );
  const excelBuffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([excelBuffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const draftSuffix = isDraft ? "_DRAFT_PREVIEW" : "";
  triggerBlobDownload(blob, `PF_ECR_Format_${periodMonth}${draftSuffix}.xlsx`);
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. PF ECR FORMAT (TXT)
// Matches reference: "PF_ECR_Sep26.txt" (#~# delimited)
// ─────────────────────────────────────────────────────────────────────────────

export function downloadPfEcrTxt(
  txtContent: string,
  periodMonth: string,
  _companyName?: string,
  isDraft = false,
) {
  const draftSuffix = isDraft ? "_DRAFT_PREVIEW" : "";
  const blob = new Blob([txtContent], { type: "text/plain;charset=utf-8" });
  triggerBlobDownload(blob, `PF_ECR_${periodMonth}${draftSuffix}.txt`);
}
