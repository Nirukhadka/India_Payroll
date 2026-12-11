import { describe, expect, test } from "vitest";
import ExcelJS from "exceljs";
import {
  generateEsiMonthlyUploadWorkbook,
  generatePfEcrWorkbook,
  sanitizeSpreadsheetCell,
} from "./statutory-excel";

describe("Statutory ExcelJS Migration & Formula Injection Protection", () => {
  test("sanitizeSpreadsheetCell neutralizes formula prefixes without altering numbers", () => {
    expect(sanitizeSpreadsheetCell("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(sanitizeSpreadsheetCell("+1+1")).toBe("'+1+1");
    expect(sanitizeSpreadsheetCell("-100")).toBe("'-100");
    expect(sanitizeSpreadsheetCell("@SUM(A1:A2)")).toBe("'@SUM(A1:A2)");
    expect(sanitizeSpreadsheetCell("\t=1+1")).toBe("'\t=1+1");
    expect(sanitizeSpreadsheetCell("\r=1+1")).toBe("'\r=1+1");
    expect(sanitizeSpreadsheetCell("Normal Name")).toBe("Normal Name");
    expect(sanitizeSpreadsheetCell("नirmala खड्का")).toBe("नirmala खड्का");
    expect(sanitizeSpreadsheetCell(25000)).toBe(25000);
    expect(sanitizeSpreadsheetCell(-500)).toBe(-500);
    expect(sanitizeSpreadsheetCell(0)).toBe(0);
    expect(sanitizeSpreadsheetCell("")).toBe("");
  });

  test("generateEsiMonthlyUploadWorkbook writes valid XLSX buffer readable by ExcelJS", async () => {
    const wb = generateEsiMonthlyUploadWorkbook(
      [
        {
          insuranceNo: "1234567890",
          name: "Test Employee",
          daysWorked: 30,
          totalMonthlyWages: 18000,
        },
      ],
      false,
    );
    const buf = await wb.xlsx.writeBuffer();
    const loaded = new ExcelJS.Workbook();
    await loaded.xlsx.load(buf);
    const ws = loaded.getWorksheet("Sheet1");
    expect(ws).toBeDefined();
    expect(ws?.getRow(2).getCell(1).value).toBe("1234567890");
    expect(ws?.getRow(2).getCell(2).value).toBe("Test Employee");
    expect(ws?.getRow(2).getCell(4).value).toBe(18000);
  });

  test("generatePfEcrWorkbook neutralizes formula injection in company/employee fields", async () => {
    const wb = generatePfEcrWorkbook(
      "=HYPERLINK(\"http://evil.test\",\"Click\")",
      "Bengaluru",
      [
        {
          slNo: 1,
          employeeNo: "+EMP001",
          uan: "100123456789",
          name: "@Admin",
          grossWages: 50000,
          epfWages: 15000,
          epsWages: 15000,
          edliWages: 15000,
          epfContribution: 1800,
          epsContribution: 1250,
          epfEpsDiff: 550,
          ncpDays: 0,
          refundOfAdvances: 0,
        },
      ],
      false,
    );
    const buf = await wb.xlsx.writeBuffer();
    const loaded = new ExcelJS.Workbook();
    await loaded.xlsx.load(buf);
    const ws = loaded.getWorksheet("PF ECR");
    expect(ws).toBeDefined();
    expect(ws?.getRow(1).getCell(1).value).toBe("'=HYPERLINK(\"http://evil.test\",\"Click\")");
    expect(ws?.getRow(6).getCell(2).value).toBe("'+EMP001");
    expect(ws?.getRow(6).getCell(4).value).toBe("'@Admin");
    expect(ws?.getRow(6).getCell(5).value).toBe(50000);
  });
});
