import ExcelJS from "exceljs";

export interface RevisionExportRow {
  effectiveDate: number;
  grossSalary: number;
}

export interface EmployeeExportInfo {
  firstName: string;
  lastName: string;
  employeeIdNumber?: string;
  designation?: string;
  department?: string;
}

export async function buildSalaryRevisionWorkbook(
  employee: EmployeeExportInfo,
  revisionsDesc: RevisionExportRow[],
): Promise<Uint8Array> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Salary Revision History");
  ws.addRow([
    `Employee: ${employee.firstName} ${employee.lastName}`,
    `Emp No: ${employee.employeeIdNumber || "—"}`,
  ]);
  ws.addRow([]);
  ws.addRow([
    "Effective Date",
    "Payout Month",
    "Monthly CTC (INR)",
    "Revision Change (%)",
    "Revision Change (INR)",
    "Designation",
    "Department",
  ]);

  revisionsDesc.forEach((r, idx) => {
    const prev = revisionsDesc[idx + 1];
    const diff = prev ? r.grossSalary - prev.grossSalary : 0;
    const pct = prev && prev.grossSalary > 0 ? Number(((diff / prev.grossSalary) * 100).toFixed(2)) : 0;
    const d = new Date(r.effectiveDate);
    const payout = Number.isNaN(d.getTime())
      ? "—"
      : d.toLocaleDateString("en-GB", { month: "short", year: "numeric" }).toUpperCase();
    ws.addRow([
      Number.isNaN(d.getTime()) ? String(r.effectiveDate) : d,
      payout,
      r.grossSalary,
      pct,
      diff,
      employee.designation || "—",
      employee.department || "—",
    ]);
  });

  const buf = await wb.xlsx.writeBuffer();
  return new Uint8Array(buf);
}
