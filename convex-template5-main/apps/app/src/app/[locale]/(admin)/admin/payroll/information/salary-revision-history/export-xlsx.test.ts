import { describe, expect, test } from "bun:test";
import ExcelJS from "exceljs";
import { buildSalaryRevisionWorkbook } from "./export-xlsx";

describe("Salary Revision History XLSX Export", () => {
  test("1. Generates valid .xlsx with numeric CTC, percentage, and amount for multiple revisions", async () => {
    const buf = await buildSalaryRevisionWorkbook(
      { firstName: "H Preetham", lastName: "Reddy", employeeIdNumber: "NH-OL-637", designation: "Video Editor", department: "Media" },
      [
        { effectiveDate: new Date("2026-12-01").getTime(), grossSalary: 60000 },
        { effectiveDate: new Date("2026-09-01").getTime(), grossSalary: 40000 },
      ],
    );
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf as any);
    const ws = wb.getWorksheet("Salary Revision History");
    expect(ws).toBeDefined();
    expect(ws!.getRow(1).getCell(1).value).toBe("Employee: H Preetham Reddy");
    expect(ws!.getRow(1).getCell(2).value).toBe("Emp No: NH-OL-637");
    expect(ws!.getRow(4).getCell(3).value).toBe(60000);
    expect(ws!.getRow(4).getCell(4).value).toBe(50);
    expect(ws!.getRow(4).getCell(5).value).toBe(20000);
    expect(ws!.getRow(5).getCell(3).value).toBe(40000);
    expect(ws!.getRow(5).getCell(4).value).toBe(0);
  });

  test("2. Handles single revision, missing optional fields, and special characters", async () => {
    const buf = await buildSalaryRevisionWorkbook(
      { firstName: "O'Connor", lastName: "S & P", employeeIdNumber: "VC-01" },
      [{ effectiveDate: new Date("2026-11-01").getTime(), grossSalary: 25000 }],
    );
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf as any);
    const ws = wb.getWorksheet("Salary Revision History")!;
    expect(ws.getRow(4).getCell(3).value).toBe(25000);
    expect(ws.getRow(4).getCell(6).value).toBe("—");
    expect(ws.getRow(4).getCell(7).value).toBe("—");
  });
});
