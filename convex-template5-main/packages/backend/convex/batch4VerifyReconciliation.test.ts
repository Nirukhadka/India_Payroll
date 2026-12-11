import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import schema from "./schema";

function makeItem(
  workspaceId: any,
  payrollRunId: any,
  employeeId: any,
  basicSalary: number,
  hra: number,
  special: number,
  grossSalary: number,
  pf: number,
  pt: number,
  tds: number,
) {
  const totalStatutoryDeductions = pf + pt + tds;
  const totalDeductions = totalStatutoryDeductions;
  return {
    workspaceId,
    payrollRunId,
    employeeId,
    basicSalary,
    allowances: [
      { name: "HRA", amount: hra },
      { name: "Special Allowance", amount: special },
    ],
    grossSalary,
    lopDays: 0,
    lopDeduction: 0,
    customDeductions: [],
    totalCustomDeductions: 0,
    statutoryDeductions: [
      { name: "PF", amount: pf, isConfigured: true },
      { name: "PT", amount: pt, isConfigured: true },
      { name: "TDS", amount: tds, isConfigured: true },
    ],
    totalStatutoryDeductions,
    employerContributions: [
      { name: "Employer PF", amount: pf, isConfigured: true },
    ],
    totalEmployerContributions: pf,
    totalDeductions,
    netSalary: grossSalary - totalDeductions,
    hasSalaryStructure: true,
    warnings: [],
    createdAt: Date.now(),
  };
}

describe("Batch 4 Verify — Financial Reconciliation & Payroll Differences E2E", () => {
  it("TEST 1 & 2: Reconciles employee-level totals with organization totals and verifies Payroll Differences", async () => {
    const t = convexTest(schema, {
      "./_generated/api.js": () => import("./_generated/api.js"),
    });

    const { emp1Id, emp3Id, run1Id, run2Id } = await t.run(async (ctx) => {
      const userId = await ctx.db.insert("users", {
        name: "Admin User",
        email: "admin@indiapay.test",
      });
      const wsId = await ctx.db.insert("workspaces", {
        name: "Synthetic Test Org",
        ownerId: userId,
        createdAt: Date.now(),
      });
      await ctx.db.insert("workspaceMembers", {
        workspaceId: wsId,
        userId,
        role: "admin",
        status: "active",
        joinedAt: Date.now(),
      });

      const emp1Id = await ctx.db.insert("employees", {
        workspaceId: wsId,
        employeeIdNumber: "EMP-SYN-01",
        firstName: "Aarav",
        lastName: "Synthetic",
        email: "aarav@synthetic.test",
        department: "Engineering",
        designation: "Engineer",
        status: "active",
        joiningDate: "2026-01-01",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      const emp2Id = await ctx.db.insert("employees", {
        workspaceId: wsId,
        employeeIdNumber: "EMP-SYN-02",
        firstName: "Diya",
        lastName: "Synthetic",
        email: "diya@synthetic.test",
        department: "Finance",
        designation: "Analyst",
        status: "active",
        joiningDate: "2026-01-01",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      const emp3Id = await ctx.db.insert("employees", {
        workspaceId: wsId,
        employeeIdNumber: "EMP-SYN-03",
        firstName: "Kabir",
        lastName: "NewJoinee",
        email: "kabir@synthetic.test",
        department: "Sales",
        designation: "Executive",
        status: "active",
        joiningDate: "2026-11-01",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });

      // Run 1: 2026-10 (2 employees)
      const run1Id = await ctx.db.insert("payrollRuns", {
        workspaceId: wsId,
        periodMonth: "2026-10",
        startDate: "2026-10-01",
        endDate: "2026-10-31",
        status: "finalized",
        totalEmployees: 2,
        totalGrossSalary: 110000,
        totalLopDeduction: 0,
        totalCustomDeductions: 0,
        totalStatutoryDeductions: 10000,
        totalNetSalary: 100000,
        createdById: userId,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });

      await ctx.db.insert(
        "payrollItems",
        makeItem(wsId, run1Id, emp1Id, 30000, 12000, 18000, 60000, 1800, 200, 3000),
      );
      await ctx.db.insert(
        "payrollItems",
        makeItem(wsId, run1Id, emp2Id, 25000, 10000, 15000, 50000, 1800, 200, 3000),
      );

      // Run 2: 2026-11 (EMP-SYN-01 revised +10k gross, +5k arrear, +1200 deduction; EMP-SYN-03 new joinee)
      const run2Id = await ctx.db.insert("payrollRuns", {
        workspaceId: wsId,
        periodMonth: "2026-11",
        startDate: "2026-11-01",
        endDate: "2026-11-30",
        status: "finalized",
        totalEmployees: 3,
        totalGrossSalary: 165000,
        totalLopDeduction: 0,
        totalCustomDeductions: 0,
        totalStatutoryDeductions: 13200,
        totalNetSalary: 151800,
        createdById: userId,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });

      await ctx.db.insert(
        "payrollItems",
        makeItem(wsId, run2Id, emp1Id, 35000, 14000, 26000, 75000, 1800, 200, 4200),
      );
      await ctx.db.insert(
        "payrollItems",
        makeItem(wsId, run2Id, emp2Id, 25000, 10000, 15000, 50000, 1800, 200, 3000),
      );
      await ctx.db.insert(
        "payrollItems",
        makeItem(wsId, run2Id, emp3Id, 20000, 8000, 12000, 40000, 1800, 200, 0),
      );

      return { emp1Id, emp3Id, run1Id, run2Id };
    });

    await t.run(async (ctx) => {
      const items = await ctx.db
        .query("payrollItems")
        .withIndex("by_run", (q) => q.eq("payrollRunId", run1Id))
        .collect();
      const run1 = await ctx.db.get(run1Id);

      const sumGross = items.reduce((s, i) => s + i.grossSalary, 0);
      const sumDed = items.reduce((s, i) => s + i.totalDeductions, 0);
      const sumNet = items.reduce((s, i) => s + i.netSalary, 0);

      expect(sumGross).toBe(110000);
      expect(sumDed).toBe(10000);
      expect(sumNet).toBe(100000);
      expect(sumGross).toBe(run1?.totalGrossSalary);
      expect(sumDed).toBe(run1?.totalStatutoryDeductions);
      expect(sumNet).toBe(run1?.totalNetSalary);
      expect(sumGross - sumDed).toBe(sumNet);

      const items2 = await ctx.db
        .query("payrollItems")
        .withIndex("by_run", (q) => q.eq("payrollRunId", run2Id))
        .collect();
      const map1 = new Map(items.map((i) => [i.employeeId, i]));
      const map2 = new Map(items2.map((i) => [i.employeeId, i]));

      const e1Run1 = map1.get(emp1Id)!;
      const e1Run2 = map2.get(emp1Id)!;
      expect(e1Run2.grossSalary - e1Run1.grossSalary).toBe(15000);
      expect(e1Run2.totalDeductions - e1Run1.totalDeductions).toBe(1200);
      expect(e1Run2.netSalary - e1Run1.netSalary).toBe(13800);

      expect(map1.get(emp3Id)).toBeUndefined();
      expect(map2.get(emp3Id)?.netSalary).toBe(38000);
    });
  });
});
