import { describe, expect, test } from "bun:test";
import {
  buildSalaryRevisionCsv,
  paginateAnalyticsRows,
  type SalaryRevisionAnalyticsRow,
} from "./analytics-utils";

function makeRows(count: number): SalaryRevisionAnalyticsRow[] {
  return Array.from({ length: count }, (_, i) => {
    const prior = i === 0 ? 0 : 50000 + i * 1000;
    const revised = 60000 + i * 1000;
    const diff = revised - prior;
    const pct = prior > 0 ? Number(((diff / prior) * 100).toFixed(2)) : 0;
    return {
      index: i + 1,
      empNo: `SYNTH-${String(i + 1).padStart(3, "0")}`,
      name: i === 1 ? 'Alpha, "Test" User' : `Synthetic Emp ${i + 1}`,
      experience: `${(i % 12) + 1}m`,
      designation: "Engineer",
      department: "Technology",
      revisedSalary: revised,
      priorSalary: prior,
      difference: diff,
      percent: pct,
      monthsSinceRevision: (i % 12) + 1,
    };
  });
}

describe("Salary Revision Analytics — CSV Export & Multi-Page Pagination", () => {
  test("6-month and 1-month CSV exports match filtered datasets and escape special characters", () => {
    const allRows = makeRows(5);
    const sixMonthRows = allRows.filter((r) => r.monthsSinceRevision <= 6);
    const oneMonthRows = allRows.filter((r) => r.monthsSinceRevision <= 1);

    const csv6 = buildSalaryRevisionCsv(sixMonthRows);
    const lines6 = csv6.split("\n");
    expect(lines6[0]).toBe(
      "#,Employee Number,Name,Experience,Designation,Department,Revised Salary,Prior Salary,Difference,Percent",
    );
    expect(lines6.length).toBe(1 + sixMonthRows.length);
    expect(csv6).toContain('"Alpha, ""Test"" User"');

    const csv1 = buildSalaryRevisionCsv(oneMonthRows);
    const lines1 = csv1.split("\n");
    expect(lines1.length).toBe(1 + oneMonthRows.length);
    expect(lines1.length).toBeLessThan(lines6.length);
  });

  test("Multi-page pagination with 25 synthetic records (10/10/5) and full-dataset export", () => {
    const rows25 = makeRows(25);
    const p1 = paginateAnalyticsRows(rows25, 1, 10);
    const p2 = paginateAnalyticsRows(rows25, 2, 10);
    const p3 = paginateAnalyticsRows(rows25, 3, 10);

    expect(p1.totalPages).toBe(3);
    expect(p1.pagedRows.length).toBe(10);
    expect(p2.pagedRows.length).toBe(10);
    expect(p3.pagedRows.length).toBe(5);

    const allIds = [...p1.pagedRows, ...p2.pagedRows, ...p3.pagedRows].map(
      (r) => r.empNo,
    );
    expect(new Set(allIds).size).toBe(25);

    const fullCsv = buildSalaryRevisionCsv(rows25);
    expect(fullCsv.split("\n").length).toBe(26);
  });
});
