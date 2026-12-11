export interface SalaryRevisionAnalyticsRow {
  index: number;
  empNo: string;
  name: string;
  experience: string;
  designation: string;
  department: string;
  revisedSalary: number;
  priorSalary: number;
  difference: number;
  percent: number;
  monthsSinceRevision: number;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildSalaryRevisionCsv(rows: SalaryRevisionAnalyticsRow[]): string {
  const header = [
    "#",
    "Employee Number",
    "Name",
    "Experience",
    "Designation",
    "Department",
    "Revised Salary",
    "Prior Salary",
    "Difference",
    "Percent",
  ].join(",");

  const lines = rows.map((r) =>
    [
      r.index,
      escapeCsvCell(r.empNo),
      escapeCsvCell(r.name),
      escapeCsvCell(r.experience),
      escapeCsvCell(r.designation),
      escapeCsvCell(r.department),
      r.revisedSalary,
      r.priorSalary,
      r.difference,
      r.percent,
    ].join(","),
  );

  return [header, ...lines].join("\n");
}

export function paginateAnalyticsRows<T>(
  rows: T[],
  page: number,
  pageSize: number = 10,
): { pagedRows: T[]; totalPages: number } {
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const pagedRows = rows.slice((safePage - 1) * pageSize, safePage * pageSize);
  return { pagedRows, totalPages };
}
