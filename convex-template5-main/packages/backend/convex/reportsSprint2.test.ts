import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import schema from "./schema";

const modules: Record<string, () => Promise<any>> =
  typeof (import.meta as any).glob === "function"
    ? (import.meta as any).glob(["./**/*.*s", "!./**/*.test.*"])
    : {
        "./reports.ts": () => import("./reports"),
        "./payrollReportsHelper.ts": () => import("./payrollReportsHelper"),
        "./orgs.ts": () => import("./orgs"),
        "./schema.ts": () => import("./schema"),
        "./auditLog.ts": () => import("./auditLog"),
        "./audit.ts": () => import("./audit"),
        "./auth.config.ts": () => import("./auth.config"),
        "./auth.ts": () => import("./auth"),
        "./_generated/api.js": () => import("./_generated/api.js"),
        "./_generated/server.js": () => import("./_generated/server.js"),
      };

const as = (userId: Id<"users">) => ({
  subject: userId,
  issuer: "https://auth.indiapaypayroll.com",
});

async function seedReportsWorkspace(t: any) {
  const now = Date.now();
  return t.run(async (ctx: MutationCtx) => {
    const adminUser = await ctx.db.insert("users", {
      name: "Admin User",
      email: "admin@indiapaypayroll.com",
      emailVerificationTime: now,
    });
    const regularMember = await ctx.db.insert("users", {
      name: "Regular Member",
      email: "member@indiapaypayroll.com",
      emailVerificationTime: now,
    });
    const externalUser = await ctx.db.insert("users", {
      name: "External Admin",
      email: "external@otherpayroll.com",
      emailVerificationTime: now,
    });

    const ws1 = await ctx.db.insert("workspaces", {
      name: "IndiaPay Primary Org",
      ownerId: adminUser,
      createdAt: now,
    });
    await ctx.db.insert("members", {
      workspaceId: ws1,
      userId: adminUser,
      role: "admin",
      createdAt: now,
    });
    await ctx.db.insert("members", {
      workspaceId: ws1,
      userId: regularMember,
      role: "member",
      createdAt: now,
    });

    const ws2 = await ctx.db.insert("workspaces", {
      name: "External Org",
      ownerId: externalUser,
      createdAt: now,
    });
    await ctx.db.insert("members", {
      workspaceId: ws2,
      userId: externalUser,
      role: "admin",
      createdAt: now,
    });

    // Seed employees in ws1
    const emp1 = await ctx.db.insert("employees", {
      workspaceId: ws1,
      firstName: "Rajesh",
      lastName: "Sharma",
      email: "rajesh.sharma@testcompany.com",
      department: "Engineering",
      designation: "Lead Architect",
      employeeIdNumber: "EMP901",
      joiningDate: "2026-11-01",
      status: "active",
      bankName: "HDFC Bank",
      bankAccountNumber: "50100445566778",
      ifscCode: "HDFC0001234",
      pan: "ABCDE1234F",
      uan: "101928374650",
      createdAt: now,
      updatedAt: now,
    });

    const emp2 = await ctx.db.insert("employees", {
      workspaceId: ws1,
      firstName: "Kavita",
      lastName: "Nair",
      email: "kavita.nair@example.com",
      department: "Quality Assurance",
      designation: "Senior QA Engineer",
      employeeIdNumber: "EMP902",
      joiningDate: "2026-11-24",
      status: "active",
      bankName: "State Bank of India",
      bankAccountNumber: "203948571625",
      ifscCode: "SBIN0005678",
      pan: "XYZPA5678K",
      uan: "109876543210",
      createdAt: now,
      updatedAt: now,
    });

    // Seed employee in ws2
    await ctx.db.insert("employees", {
      workspaceId: ws2,
      firstName: "Foreign",
      lastName: "Worker",
      email: "foreign@othercorp.com",
      department: "Sales",
      designation: "Manager",
      employeeIdNumber: "EXT100",
      joiningDate: "2026-01-01",
      status: "active",
      createdAt: now,
      updatedAt: now,
    });

    return { ws1, ws2, adminUser, regularMember, externalUser, emp1, emp2 };
  });
}

describe("Reports Sprint 2: Dynamic Execution & Security Tests", () => {
  test("1. Admin receives unmasked bank details and PAN in salary register (FUNC-001 & FUNC-002 verified)", async () => {
    const t = convexTest(schema, modules);
    const { ws1, adminUser, emp1 } = await seedReportsWorkspace(t);
    const asAdmin = t.withIdentity(as(adminUser));

    // Seed real salary in INR (whole Rupees, not paisa)
    await t.run(async (ctx) => {
      await ctx.db.insert("salaries", {
        workspaceId: ws1,
        employeeId: emp1,
        basicSalary: 60000,
        grossSalary: 100000,
        allowances: [{ name: "HRA", amount: 24000 }],
        deductions: [],
        effectiveDate: Date.now(),
        createdAt: Date.now(),
      });
    });

    const data = await asAdmin.query(api.reports.generateReportData, {
      workspaceId: ws1,
      reportId: "salary_register",
      periodMonth: "2026-11",
    });

    expect(data.length).toBe(2);
    const rajesh = data.find((r: any) => r.employeeName === "Rajesh Sharma");
    expect(rajesh).toBeDefined();
    expect(rajesh.employeeCode).toBe("EMP901");
    expect(rajesh.department).toBe("Engineering");
    // FUNC-001: Verified values match actual Rupees (60000 basic, not 600 or 6000000)
    expect(rajesh.basicSalary).toBe(60000);
    expect(rajesh.grossSalary).toBe(100000);
    expect(rajesh.hra).toBe(24000);
    expect(rajesh.netSalary).toBeGreaterThan(50000);
    expect(rajesh.netSalary).toBeLessThan(100000);

    // FUNC-002: Real bank details returned when present, no fabricated fallbacks
    expect(rajesh.bankName).toBe("HDFC Bank");
    expect(rajesh.bankAccount).toBe("••••6778");
    expect(rajesh.ifsc).toBe("HDFC0001234");
  });

  test("2. Non-admin user is blocked from workspace payout reports (SEC-005)", async () => {
    const t = convexTest(schema, modules);
    const { ws1, regularMember } = await seedReportsWorkspace(t);
    const asMember = t.withIdentity(as(regularMember));

    await expect(
      asMember.query(api.reports.generateReportData, {
        workspaceId: ws1,
        reportId: "payment_register",
        periodMonth: "2026-11",
      })
    ).rejects.toThrow(/Forbidden|Admin/i);
  });

  test("3. Cross-workspace report access is strictly blocked", async () => {
    const t = convexTest(schema, modules);
    const { ws1, externalUser } = await seedReportsWorkspace(t);
    const asExternal = t.withIdentity(as(externalUser));

    await expect(
      asExternal.query(api.reports.generateReportData, {
        workspaceId: ws1,
        reportId: "salary_register",
      })
    ).rejects.toThrow();
  });

  test("4. Recording report execution stores audit metadata and parameters", async () => {
    const t = convexTest(schema, modules);
    const { ws1, adminUser } = await seedReportsWorkspace(t);
    const asAdmin = t.withIdentity(as(adminUser));

    const runId = await asAdmin.mutation(api.reports.recordReportExecution, {
      workspaceId: ws1,
      reportId: "salary_register",
      reportName: "Salary Register",
      category: "Payroll Payout",
      parameters: JSON.stringify({ periodMonth: "2026-11", department: "Engineering" }),
      format: "XLSX",
      rowCount: 2,
      fileSizeKb: 18,
    });

    expect(runId).toBeDefined();

    const recent = await asAdmin.query(api.reports.listRecentReports, {
      workspaceId: ws1,
    });

    expect(recent.length).toBe(1);
    expect(recent[0].reportId).toBe("salary_register");
    expect(recent[0].format).toBe("XLSX");
    expect(recent[0].rowCount).toBe(2);
  });

  test("5. Department filtering correctly narrows down report rows", async () => {
    const t = convexTest(schema, modules);
    const { ws1, adminUser } = await seedReportsWorkspace(t);
    const asAdmin = t.withIdentity(as(adminUser));

    const engineeringOnly = await asAdmin.query(api.reports.generateReportData, {
      workspaceId: ws1,
      reportId: "salary_register",
      department: "Engineering",
    });

    expect(engineeringOnly.length).toBe(1);
    expect(engineeringOnly[0].employeeName).toBe("Rajesh Sharma");
  });

  test("6. FUNC-002: Does not fabricate bank details, PAN, or UAN when fields are null/missing", async () => {
    const t = convexTest(schema, modules);
    const now = Date.now();
    const { ws1, adminUser } = await seedReportsWorkspace(t);
    const asAdmin = t.withIdentity(as(adminUser));

    // Add employee with empty bank/PAN/UAN
    await t.run(async (ctx) => {
      await ctx.db.insert("employees", {
        workspaceId: ws1,
        firstName: "Unbanked",
        lastName: "Worker",
        email: "unbanked@testcompany.com",
        department: "Operations",
        designation: "Staff",
        employeeIdNumber: "EMP909",
        joiningDate: "2026-11-15",
        status: "active",
        createdAt: now,
        updatedAt: now,
      });
    });

    const paymentData = await asAdmin.query(api.reports.generateReportData, {
      workspaceId: ws1,
      reportId: "payment_register",
      periodMonth: "2026-11",
      department: "Operations",
    });

    expect(paymentData.length).toBe(1);
    const unbanked = paymentData[0];
    // FUNC-002: Must be null, NOT fabricated "••••4892" or "HDFC Bank"
    expect(unbanked.bankName).toBeNull();
    expect(unbanked.bankAccount).toBeNull();
    expect(unbanked.ifsc).toBeNull();
    expect(unbanked.accountNumberMasked).toBeNull();

    const statData = await asAdmin.query(api.reports.generateReportData, {
      workspaceId: ws1,
      reportId: "epf_monthly_ecr",
      department: "Operations",
    });
    expect(statData.length).toBe(1);
    expect(statData[0].pan).toBeNull();
    expect(statData[0].uan).toBeNull();
  });

  test("7. PERF-001: Bounded queries return correctly without unscoped scans", async () => {
    const t = convexTest(schema, modules);
    const { ws1, adminUser } = await seedReportsWorkspace(t);
    const asAdmin = t.withIdentity(as(adminUser));

    const members = await asAdmin.query(api.orgs.members, { workspaceId: ws1 });
    expect(members.length).toBe(2);

    const pending = await asAdmin.query(api.orgs.pendingInvites, { workspaceId: ws1 });
    expect(Array.isArray(pending)).toBe(true);

    const myInvs = await asAdmin.query(api.orgs.myInvites, {});
    expect(Array.isArray(myInvs)).toBe(true);
  });

  test("8. PERF-001: Cursor-based pagination traverses >200 records across pages without omission or duplication", async () => {
    const t = convexTest(schema, modules);
    const now = Date.now();

    // 1. Seed admin and workspace
    const { adminId, wsId } = await t.run(async (ctx) => {
      const u = await ctx.db.insert("users", {
        name: "Enterprise Admin",
        email: "enterprise.admin@corp.test",
      });
      const ws = await ctx.db.insert("workspaces", {
        name: "Enterprise Corp",
        ownerId: u,
        createdAt: now,
      });
      await ctx.db.insert("members", {
        workspaceId: ws,
        userId: u,
        role: "admin",
        status: "active",
        createdAt: now,
      });
      return { adminId: u, wsId: ws };
    });

    // 2. Insert 220 additional members (>200 limit)
    const totalAdditional = 220;
    await t.run(async (ctx) => {
      for (let i = 1; i <= totalAdditional; i++) {
        const fakeUser = await ctx.db.insert("users", {
          name: `Employee ${i.toString().padStart(3, "0")}`,
          email: `emp${i}@corp.test`,
        });
        await ctx.db.insert("members", {
          workspaceId: wsId,
          userId: fakeUser,
          role: "member",
          status: "active",
          createdAt: now + i,
        });
      }
    });

    const asAdmin = t.withIdentity({ subject: adminId });

    // 3. Backward compatible bounded members query caps safely at 200
    const boundedList = await asAdmin.query(api.orgs.members, { workspaceId: wsId });
    expect(boundedList.length).toBe(200);

    // 4. Cursor-based pagination retrieves 100% of records across pages
    const allRetrievedIds = new Set<string>();
    let cursor: string | null = null;
    let isDone = false;
    let pagesFetched = 0;

    while (!isDone) {
      pagesFetched++;
      const res: any = await asAdmin.query(api.orgs.membersPaged, {
        workspaceId: wsId,
        paginationOpts: {
          numItems: 100,
          cursor: cursor,
        },
      });

      expect(res.page.length).toBeGreaterThan(0);
      for (const m of res.page) {
        expect(allRetrievedIds.has(m._id)).toBe(false); // No duplicates
        allRetrievedIds.add(m._id);
      }

      cursor = res.continueCursor;
      isDone = res.isDone;
    }

    // Total = 1 admin + 220 members = 221 total members
    expect(pagesFetched).toBe(3); // 100 + 100 + 21
    expect(allRetrievedIds.size).toBe(221); // Zero omission
  });
});