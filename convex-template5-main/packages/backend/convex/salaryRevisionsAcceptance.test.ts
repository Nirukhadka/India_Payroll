import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules: Record<string, () => Promise<unknown>> = {
  "./payrollRevisionsHelper.ts": () => import("./payrollRevisionsHelper"),
  "./orgs.ts": () => import("./orgs"),
  "./auditLog.ts": () => import("./auditLog"),
  "./sessions.ts": () => import("./sessions"),
  "./_generated/api.ts": () => import("./_generated/api"),
  "./_generated/server.ts": () => import("./_generated/server"),
};

async function setupTestWorkspace(t: ReturnType<typeof convexTest>) {
  return await t.run(async (ctx) => {
    const admin1 = await ctx.db.insert("users", {
      email: "admin1@acme.test",
      name: "Admin One",
    });
    const admin2 = await ctx.db.insert("users", {
      email: "admin2@acme.test",
      name: "Admin Two",
    });
    const empUser = await ctx.db.insert("users", {
      email: "emp@acme.test",
      name: "Employee User",
    });
    const otherAdmin = await ctx.db.insert("users", {
      email: "other@beta.test",
      name: "Other Admin",
    });

    const orgA = await ctx.db.insert("workspaces", {
      name: "Acme Test",
      ownerId: admin1,
      createdAt: Date.now(),
    });
    const orgB = await ctx.db.insert("workspaces", {
      name: "Beta Test",
      ownerId: otherAdmin,
      createdAt: Date.now(),
    });

    const now = Date.now();
    await ctx.db.insert("members", {
      userId: admin1,
      workspaceId: orgA,
      role: "admin",
      status: "active",
      createdAt: now,
    });
    await ctx.db.insert("members", {
      userId: admin2,
      workspaceId: orgA,
      role: "admin",
      status: "active",
      createdAt: now,
    });
    await ctx.db.insert("members", {
      userId: empUser,
      workspaceId: orgA,
      role: "employee",
      status: "active",
      createdAt: now,
    });
    await ctx.db.insert("members", {
      userId: otherAdmin,
      workspaceId: orgB,
      role: "admin",
      status: "active",
      createdAt: now,
    });

    const sessionA1 = await ctx.db.insert("authSessions", {
      userId: admin1,
      expirationTime: Date.now() + 86400_000,
    });
    const sessionA2 = await ctx.db.insert("authSessions", {
      userId: admin2,
      expirationTime: Date.now() + 86400_000,
    });
    const sessionEmp = await ctx.db.insert("authSessions", {
      userId: empUser,
      expirationTime: Date.now() + 86400_000,
    });
    const sessionOther = await ctx.db.insert("authSessions", {
      userId: otherAdmin,
      expirationTime: Date.now() + 86400_000,
    });

    const emp1 = await ctx.db.insert("employees", {
      workspaceId: orgA,
      firstName: "Synthetic",
      lastName: "Alpha",
      email: "alpha@acme.test",
      department: "Engineering",
      designation: "Engineer",
      status: "active",
      createdAt: now,
      updatedAt: now,
    });

    const emp2 = await ctx.db.insert("employees", {
      workspaceId: orgA,
      firstName: "Synthetic",
      lastName: "Beta",
      email: "beta@acme.test",
      department: "Product",
      designation: "PM",
      status: "active",
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("salaries", {
      workspaceId: orgA,
      employeeId: emp1,
      basicSalary: 50000,
      grossSalary: 80000,
      allowances: [{ name: "HRA", amount: 30000 }],
      deductions: [],
      effectiveDate: Date.UTC(2025, 0, 1),
      createdAt: Date.now(),
    });

    return {
      admin1,
      admin2,
      empUser,
      otherAdmin,
      orgA,
      orgB,
      emp1,
      emp2,
      asAdmin1: `${admin1}|${sessionA1}`,
      asAdmin2: `${admin2}|${sessionA2}`,
      asEmp: `${empUser}|${sessionEmp}`,
      asOther: `${otherAdmin}|${sessionOther}`,
    };
  });
}

describe("Salary Revisions Functional Acceptance", () => {
  it("creates, lists, filters by employee, approves with maker-checker & audit, and blocks re-approval", async () => {
    const t = convexTest(schema, modules);
    const env = await setupTestWorkspace(t);

    const asAdmin1 = t.withIdentity({ subject: env.asAdmin1 });
    const asAdmin2 = t.withIdentity({ subject: env.asAdmin2 });
    const asEmp = t.withIdentity({ subject: env.asEmp });
    const asOther = t.withIdentity({ subject: env.asOther });

    // Create two revisions (emp1 and emp2)
    const rev1 = await asAdmin1.mutation(
      api.payrollRevisionsHelper.createSalaryRevision,
      {
        workspaceId: env.orgA,
        employeeId: env.emp1,
        revisedGrossSalary: 100000,
        revisedBasicSalary: 60000,
        allowances: [{ name: "HRA", amount: 40000 }],
        deductions: [],
        effectiveDate: "2026-12-01",
        reason: "Annual increment",
      },
    );

    const rev2 = await asAdmin1.mutation(
      api.payrollRevisionsHelper.createSalaryRevision,
      {
        workspaceId: env.orgA,
        employeeId: env.emp2,
        revisedGrossSalary: 90000,
        revisedBasicSalary: 55000,
        allowances: [{ name: "HRA", amount: 35000 }],
        deductions: [],
        effectiveDate: "2026-12-01",
        reason: "Promotion",
      },
    );

    // 1. Load pending salary revisions
    const allRevs = await asAdmin1.query(
      api.payrollRevisionsHelper.listSalaryRevisions,
      { workspaceId: env.orgA },
    );
    expect(allRevs).toHaveLength(2);
    expect(allRevs.every((r) => r.status === "pending_approval")).toBe(true);

    // 3. Filter by individual employee
    const emp1Revs = await asAdmin1.query(
      api.payrollRevisionsHelper.listSalaryRevisions,
      { workspaceId: env.orgA, employeeId: env.emp1 },
    );
    expect(emp1Revs).toHaveLength(1);
    expect(emp1Revs[0]._id).toBe(rev1);

    // 11. Authorization & cross-workspace isolation
    await expect(
      asEmp.query(api.payrollRevisionsHelper.listSalaryRevisions, {
        workspaceId: env.orgA,
      }),
    ).rejects.toThrow();

    await expect(
      asOther.mutation(api.payrollRevisionsHelper.approveSalaryRevision, {
        workspaceId: env.orgB,
        revisionId: rev1,
      }),
    ).rejects.toThrow(/not found/i);

    // Maker-checker: creator cannot self-approve in multi-admin workspace
    await expect(
      asAdmin1.mutation(api.payrollRevisionsHelper.approveSalaryRevision, {
        workspaceId: env.orgA,
        revisionId: rev1,
      }),
    ).rejects.toThrow(/Maker-Checker/i);

    // 5. Approve one pending revision by admin2
    const approveRes = await asAdmin2.mutation(
      api.payrollRevisionsHelper.approveSalaryRevision,
      {
        workspaceId: env.orgA,
        revisionId: rev1,
      },
    );
    expect(approveRes.success).toBe(true);

    // 9. Confirm already approved record cannot be approved again
    await expect(
      asAdmin2.mutation(api.payrollRevisionsHelper.approveSalaryRevision, {
        workspaceId: env.orgA,
        revisionId: rev1,
      }),
    ).rejects.toThrow(/Cannot approve revision with status approved/i);

    // 12 & 13. Verify persisted status, approver identity, timestamp, salary record, and audit events
    const afterRevs = await asAdmin1.query(
      api.payrollRevisionsHelper.listSalaryRevisions,
      { workspaceId: env.orgA },
    );
    const approvedRev = afterRevs.find((r) => r._id === rev1)!;
    const pendingRev = afterRevs.find((r) => r._id === rev2)!;

    expect(approvedRev.status).toBe("approved");
    expect(approvedRev.approvedById).toBe(env.admin2);
    expect(typeof approvedRev.approvedAt).toBe("number");
    expect(pendingRev.status).toBe("pending_approval");

    await t.run(async (ctx) => {
      const salariesEmp1 = await ctx.db
        .query("salaries")
        .withIndex("by_employee", (q) => q.eq("employeeId", env.emp1))
        .collect();
      expect(salariesEmp1).toHaveLength(2);
      const newSalary = salariesEmp1.find(
        (s) => s.grossSalary === 100000,
      )!;
      expect(newSalary.effectiveDate).toBe(new Date("2026-12-01").getTime());

      // Pending revision must NOT create a salary record
      const salariesEmp2 = await ctx.db
        .query("salaries")
        .withIndex("by_employee", (q) => q.eq("employeeId", env.emp2))
        .collect();
      expect(salariesEmp2).toHaveLength(0);

      const audits = await ctx.db
        .query("auditLogs")
        .withIndex("by_workspace", (q) => q.eq("workspaceId", env.orgA))
        .collect();
      expect(
        audits.some((a) => a.action === "salary_revision.create"),
      ).toBe(true);
      expect(
        audits.some((a) => a.action === "salary_revision.approve"),
      ).toBe(true);
    });
  });

  it("validates invalid salary values and component reconciliation", async () => {
    const t = convexTest(schema, modules);
    const env = await setupTestWorkspace(t);
    const asAdmin1 = t.withIdentity({ subject: env.asAdmin1 });

    await expect(
      asAdmin1.mutation(api.payrollRevisionsHelper.createSalaryRevision, {
        workspaceId: env.orgA,
        employeeId: env.emp1,
        revisedGrossSalary: 0,
        revisedBasicSalary: 0,
        allowances: [],
        deductions: [],
        effectiveDate: "2026-12-01",
        reason: "Invalid zero gross",
      }),
    ).rejects.toThrow(/greater than zero/i);

    await expect(
      asAdmin1.mutation(api.payrollRevisionsHelper.createSalaryRevision, {
        workspaceId: env.orgA,
        employeeId: env.emp1,
        revisedGrossSalary: 100000,
        revisedBasicSalary: 50000,
        allowances: [{ name: "HRA", amount: 10000 }],
        deductions: [],
        effectiveDate: "2026-12-01",
        reason: "Mismatch sum",
      }),
    ).rejects.toThrow(/Salary reconciliation failed/i);
  });

  it("supports rejection workflow, arrear/payout dates, and date/duplicate/overlap validations", async () => {
    const t = convexTest(schema, modules);
    const env = await setupTestWorkspace(t);
    const asAdmin1 = t.withIdentity({ subject: env.asAdmin1 });
    const asAdmin2 = t.withIdentity({ subject: env.asAdmin2 });
    const asEmp = t.withIdentity({ subject: env.asEmp });
    const asOther = t.withIdentity({ subject: env.asOther });

    // 10. Invalid dates
    await expect(
      asAdmin1.mutation(api.payrollRevisionsHelper.createSalaryRevision, {
        workspaceId: env.orgA,
        employeeId: env.emp1,
        revisedGrossSalary: 100000,
        revisedBasicSalary: 60000,
        allowances: [{ name: "HRA", amount: 40000 }],
        deductions: [],
        effectiveDate: "2026-02-30",
        reason: "Invalid calendar date",
      }),
    ).rejects.toThrow(/Invalid effectiveDate/i);

    await expect(
      asAdmin1.mutation(api.payrollRevisionsHelper.createSalaryRevision, {
        workspaceId: env.orgA,
        employeeId: env.emp1,
        revisedGrossSalary: 100000,
        revisedBasicSalary: 60000,
        allowances: [{ name: "HRA", amount: 40000 }],
        deductions: [],
        effectiveDate: "2026-12-01",
        arrearEffectiveDate: "2026-12-15",
        reason: "Arrear after effective",
      }),
    ).rejects.toThrow(/arrearEffectiveDate cannot be after effectiveDate/i);

    // 9. Persistence of arrear and payout dates
    const rev1 = await asAdmin1.mutation(
      api.payrollRevisionsHelper.createSalaryRevision,
      {
        workspaceId: env.orgA,
        employeeId: env.emp1,
        revisedGrossSalary: 100000,
        revisedBasicSalary: 60000,
        allowances: [{ name: "HRA", amount: 40000 }],
        deductions: [],
        effectiveDate: "2026-12-01",
        arrearEffectiveDate: "2026-11-01",
        payoutDate: "2026-12-31",
        reason: "With arrear & payout",
      },
    );

    const rev2 = await asAdmin1.mutation(
      api.payrollRevisionsHelper.createSalaryRevision,
      {
        workspaceId: env.orgA,
        employeeId: env.emp2,
        revisedGrossSalary: 95000,
        revisedBasicSalary: 55000,
        allowances: [{ name: "HRA", amount: 40000 }],
        deductions: [],
        effectiveDate: "2026-12-01",
        reason: "For bulk reject",
      },
    );

    // 11. Duplicate revision prevention
    await expect(
      asAdmin1.mutation(api.payrollRevisionsHelper.createSalaryRevision, {
        workspaceId: env.orgA,
        employeeId: env.emp1,
        revisedGrossSalary: 105000,
        revisedBasicSalary: 65000,
        allowances: [{ name: "HRA", amount: 40000 }],
        deductions: [],
        effectiveDate: "2026-12-01",
        reason: "Duplicate effectiveDate",
      }),
    ).rejects.toThrow(/Duplicate salary revision/i);

    // 10. Overlapping pending revision prevention
    await expect(
      asAdmin1.mutation(api.payrollRevisionsHelper.createSalaryRevision, {
        workspaceId: env.orgA,
        employeeId: env.emp1,
        revisedGrossSalary: 105000,
        revisedBasicSalary: 65000,
        allowances: [{ name: "HRA", amount: 40000 }],
        deductions: [],
        effectiveDate: "2027-01-01",
        reason: "Overlapping pending",
      }),
    ).rejects.toThrow(/Overlapping salary revision/i);

    // 2. Rejection without a reason
    await expect(
      asAdmin2.mutation(api.payrollRevisionsHelper.rejectSalaryRevision, {
        workspaceId: env.orgA,
        revisionId: rev1,
        reason: "   ",
      }),
    ).rejects.toThrow(/Rejection reason is required/i);

    // 5. Unauthorized rejection
    await expect(
      asEmp.mutation(api.payrollRevisionsHelper.rejectSalaryRevision, {
        workspaceId: env.orgA,
        revisionId: rev1,
        reason: "Unauthorized",
      }),
    ).rejects.toThrow();

    // 6. Cross-workspace rejection
    await expect(
      asOther.mutation(api.payrollRevisionsHelper.rejectSalaryRevision, {
        workspaceId: env.orgB,
        revisionId: rev1,
        reason: "Cross workspace",
      }),
    ).rejects.toThrow(/not found/i);

    // 1 & 4. Successful rejection & bulk rejection
    await asAdmin2.mutation(api.payrollRevisionsHelper.rejectSalaryRevision, {
      workspaceId: env.orgA,
      revisionId: rev1,
      reason: "Budget freeze",
    });
    await asAdmin2.mutation(api.payrollRevisionsHelper.rejectSalaryRevision, {
      workspaceId: env.orgA,
      revisionId: rev2,
      reason: "Budget freeze",
    });

    // 3. Rejection of already rejected revision
    await expect(
      asAdmin2.mutation(api.payrollRevisionsHelper.rejectSalaryRevision, {
        workspaceId: env.orgA,
        revisionId: rev1,
        reason: "Again",
      }),
    ).rejects.toThrow(/Cannot reject revision with status rejected/i);

    // 7, 8, 9. Verify persisted arrear/payout dates, rejection metadata, audit event, and no salary insertion
    const list = await asAdmin1.query(
      api.payrollRevisionsHelper.listSalaryRevisions,
      { workspaceId: env.orgA },
    );
    const r1 = list.find((r) => r._id === rev1)!;
    expect(r1.status).toBe("rejected");
    expect(r1.rejectionReason).toBe("Budget freeze");
    expect(r1.rejectedById).toBe(env.admin2);
    expect(typeof r1.rejectedAt).toBe("number");
    expect(r1.arrearEffectiveDate).toBe("2026-11-01");
    expect(r1.payoutDate).toBe("2026-12-31");

    await t.run(async (ctx) => {
      const salariesEmp1 = await ctx.db
        .query("salaries")
        .withIndex("by_employee", (q) => q.eq("employeeId", env.emp1))
        .collect();
      expect(salariesEmp1).toHaveLength(1); // Only initial baseline salary

      const audits = await ctx.db
        .query("auditLogs")
        .withIndex("by_workspace", (q) => q.eq("workspaceId", env.orgA))
        .collect();
      expect(
        audits.some((a) => a.action === "salary_revision.reject"),
      ).toBe(true);
    });
  });
});
