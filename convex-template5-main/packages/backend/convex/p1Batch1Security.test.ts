import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules: Record<string, () => Promise<unknown>> = {
  "./accountSettings.ts": () => import("./accountSettings"),
  "./attendance.ts": () => import("./attendance"),
  "./userAdministration.ts": () => import("./userAdministration"),
  "./reports.ts": () => import("./reports"),
  "./orgs.ts": () => import("./orgs"),
  "./auditLog.ts": () => import("./auditLog"),
  "./audit.ts": () => import("./audit"),
  "./counters.ts": () => import("./counters"),
  "./notifications.ts": () => import("./notifications"),
  "./schema.ts": () => import("./schema"),
  "./_generated/api.js": () => import("./_generated/api.js"),
  "./_generated/server.js": () => import("./_generated/server.js"),
};

async function seedOrgs(t: ReturnType<typeof convexTest>) {
  const now = Date.now();
  return await t.run(async (ctx) => {
    const adminA = await ctx.db.insert("users", {
      name: "Admin A",
      email: "admin.a@orga.test",
    });
    const empA = await ctx.db.insert("users", {
      name: "Employee A",
      email: "emp.a@orga.test",
    });
    const adminB = await ctx.db.insert("users", {
      name: "Admin B",
      email: "admin.b@orgb.test",
    });
    const empB = await ctx.db.insert("users", {
      name: "Employee B",
      email: "emp.b@orgb.test",
    });
    const multiAdmin = await ctx.db.insert("users", {
      name: "Multi Admin",
      email: "multi.admin@test.local",
    });

    const orgA = await ctx.db.insert("workspaces", {
      name: "Organization A",
      ownerId: adminA,
      createdAt: now,
    });
    const orgB = await ctx.db.insert("workspaces", {
      name: "Organization B",
      ownerId: adminB,
      createdAt: now,
    });

    await ctx.db.insert("members", {
      workspaceId: orgA,
      userId: adminA,
      role: "admin",
      status: "active",
      createdAt: now,
    });
    await ctx.db.insert("members", {
      workspaceId: orgA,
      userId: empA,
      role: "member",
      status: "active",
      createdAt: now,
    });
    await ctx.db.insert("members", {
      workspaceId: orgB,
      userId: adminB,
      role: "admin",
      status: "active",
      createdAt: now,
    });
    await ctx.db.insert("members", {
      workspaceId: orgB,
      userId: empB,
      role: "member",
      status: "active",
      createdAt: now,
    });
    await ctx.db.insert("members", {
      workspaceId: orgA,
      userId: multiAdmin,
      role: "admin",
      status: "active",
      createdAt: now,
    });
    await ctx.db.insert("members", {
      workspaceId: orgB,
      userId: multiAdmin,
      role: "admin",
      status: "active",
      createdAt: now,
    });

    return { adminA, empA, adminB, empB, multiAdmin, orgA, orgB };
  });
}

describe("Batch 1 Security Remediation (SEC-007 & SEC-008)", () => {
  it("SEC-007 (accountSettings): enforces auth, admin role, cross-tenant isolation, and explicit workspaceId for multi-admin users", async () => {
    const t = convexTest(schema, modules);
    const fx = await seedOrgs(t);

    const asAdminA = t.withIdentity({ subject: fx.adminA });
    const asEmpA = t.withIdentity({ subject: fx.empA });
    const asAdminB = t.withIdentity({ subject: fx.adminB });
    const asMulti = t.withIdentity({ subject: fx.multiAdmin });

    // Negative: Unauthenticated
    await expect(
      t.query(api.accountSettings.getSubscriptionInfo, {}),
    ).rejects.toThrow(/Unauthorized/);
    await expect(t.query(api.accountSettings.getInvoices, {})).rejects.toThrow(
      /Unauthorized/,
    );
    await expect(t.query(api.accountSettings.getPayments, {})).rejects.toThrow(
      /Unauthorized/,
    );
    await expect(t.query(api.accountSettings.getTickets, {})).rejects.toThrow(
      /Unauthorized/,
    );
    await expect(
      t.query(api.accountSettings.getAccountFeatures, {}),
    ).rejects.toThrow(/Unauthorized/);

    // Negative: Employee (member)
    await expect(
      asEmpA.query(api.accountSettings.getSubscriptionInfo, {}),
    ).rejects.toThrow(/Forbidden/);
    await expect(
      asEmpA.query(api.accountSettings.getInvoices, {}),
    ).rejects.toThrow(/Forbidden/);
    await expect(
      asEmpA.query(api.accountSettings.getPayments, {}),
    ).rejects.toThrow(/Forbidden/);
    await expect(
      asEmpA.query(api.accountSettings.getTickets, {}),
    ).rejects.toThrow(/Forbidden/);
    await expect(
      asEmpA.mutation(api.accountSettings.createTicket, {
        subject: "Unauthorized ticket",
        category: "Billing",
        description: "Should fail",
        priority: "low",
      }),
    ).rejects.toThrow(/Forbidden/);
    await expect(
      asEmpA.mutation(api.accountSettings.toggleAccountFeature, {
        featureKey: "ai_assistant",
        enabled: true,
      }),
    ).rejects.toThrow(/Forbidden/);

    // Negative: Cross-tenant Admin B specifying Org A workspaceId
    await expect(
      asAdminB.query(api.accountSettings.getInvoices, { workspaceId: fx.orgA }),
    ).rejects.toThrow(/Forbidden/);
    await expect(
      asAdminB.mutation(api.accountSettings.requestPlanChange, {
        workspaceId: fx.orgA,
        planKey: "enterprise",
      }),
    ).rejects.toThrow(/Forbidden/);

    // Multi-admin ambiguity: omitting workspaceId is rejected; explicit workspaceId succeeds
    await expect(
      asMulti.query(api.accountSettings.getSubscriptionInfo, {}),
    ).rejects.toThrow(/Ambiguous workspace/);
    const subB = await asMulti.query(api.accountSettings.getSubscriptionInfo, {
      workspaceId: fx.orgB,
    });
    expect(subB).toBeDefined();

    // Positive: Single-admin Admin A works with or without explicit workspaceId
    const subA = await asAdminA.query(api.accountSettings.getSubscriptionInfo, {});
    expect(subA?.status).toBe("active");
    const tkt = await asAdminA.mutation(api.accountSettings.createTicket, {
      subject: "Org A Billing Query",
      category: "Billing",
      description: "Need GST invoice copy",
      priority: "medium",
    });
    expect(tkt.success).toBe(true);
    const tickets = await asAdminA.query(api.accountSettings.getTickets, {});
    expect(tickets.some((x) => x.subject === "Org A Billing Query")).toBe(true);
  });

  it("SEC-007 (attendance): restricts createShift to workspace Admins and listShifts to workspace Members", async () => {
    const t = convexTest(schema, modules);
    const fx = await seedOrgs(t);

    const asAdminA = t.withIdentity({ subject: fx.adminA });
    const asEmpA = t.withIdentity({ subject: fx.empA });
    const asAdminB = t.withIdentity({ subject: fx.adminB });
    const asEmpB = t.withIdentity({ subject: fx.empB });

    // Negative: Unauthenticated
    await expect(
      t.mutation(api.attendance.createShift, {
        workspaceId: fx.orgA,
        name: "Unauth Shift",
        code: "UNA",
        startTime: "09:00",
        endTime: "18:00",
        isOvernight: false,
      }),
    ).rejects.toThrow(/Not authenticated/);
    await expect(
      t.query(api.attendance.listShifts, { workspaceId: fx.orgA }),
    ).rejects.toThrow(/Not authenticated/);

    // Negative: Employee and cross-tenant Admin B cannot create shift in Org A
    await expect(
      asEmpA.mutation(api.attendance.createShift, {
        workspaceId: fx.orgA,
        name: "Emp Shift",
        code: "EMP",
        startTime: "09:00",
        endTime: "18:00",
        isOvernight: false,
      }),
    ).rejects.toThrow(/Forbidden/);
    await expect(
      asAdminB.mutation(api.attendance.createShift, {
        workspaceId: fx.orgA,
        name: "Cross Shift",
        code: "CRS",
        startTime: "09:00",
        endTime: "18:00",
        isOvernight: false,
      }),
    ).rejects.toThrow(/Forbidden/);

    // Positive: Admin A creates shift in Org A
    const shiftId = await asAdminA.mutation(api.attendance.createShift, {
      workspaceId: fx.orgA,
      name: "General Shift",
      code: "GEN",
      startTime: "09:30",
      endTime: "18:30",
      isOvernight: false,
    });
    expect(shiftId).toBeDefined();

    // Positive: Org A Employee & Admin can list Org A shifts; Org B Employee cannot
    const shiftsForEmpA = await asEmpA.query(api.attendance.listShifts, {
      workspaceId: fx.orgA,
    });
    expect(shiftsForEmpA.length).toBe(1);
    await expect(
      asEmpB.query(api.attendance.listShifts, { workspaceId: fx.orgA }),
    ).rejects.toThrow(/Forbidden/);
  });

  it("SEC-007 & SEC-008 (userAdministration & reports): restricts queries to workspace Admins and eliminates cross-tenant user enumeration", async () => {
    const t = convexTest(schema, modules);
    const fx = await seedOrgs(t);

    const asAdminA = t.withIdentity({ subject: fx.adminA });
    const asEmpA = t.withIdentity({ subject: fx.empA });
    const asAdminB = t.withIdentity({ subject: fx.adminB });
    const asEmpB = t.withIdentity({ subject: fx.empB });

    // Negative: Unauthenticated & Employee rejected on getRoles, getLinkedEmployees, listUsersWithRoles
    await expect(
      t.query(api.userAdministration.getRoles, {}),
    ).rejects.toThrow(/Unauthorized/);
    await expect(
      t.query(api.userAdministration.getLinkedEmployees, {}),
    ).rejects.toThrow(/Unauthorized/);
    await expect(
      t.query(api.userAdministration.listUsersWithRoles, {}),
    ).rejects.toThrow(/Unauthorized/);

    await expect(
      asEmpA.query(api.userAdministration.getRoles, {}),
    ).rejects.toThrow(/Forbidden/);
    await expect(
      asEmpA.query(api.userAdministration.getLinkedEmployees, {}),
    ).rejects.toThrow(/Forbidden/);
    await expect(
      asEmpA.query(api.userAdministration.listUsersWithRoles, {}),
    ).rejects.toThrow(/Forbidden/);

    // Negative: Cross-tenant Admin B cannot query Org A
    await expect(
      asAdminB.query(api.userAdministration.listUsersWithRoles, {
        workspaceId: fx.orgA,
      }),
    ).rejects.toThrow(/Forbidden/);

    // SEC-008 Isolation: Admin A sees ONLY Org A members (zero Org B users)
    const orgAUsers = await asAdminA.query(
      api.userAdministration.listUsersWithRoles,
      {},
    );
    const orgAEmails = orgAUsers.map((u) => u.email);
    expect(orgAEmails).toContain("admin.a@orga.test");
    expect(orgAEmails).toContain("emp.a@orga.test");
    expect(orgAEmails).not.toContain("admin.b@orgb.test");
    expect(orgAEmails).not.toContain("emp.b@orgb.test");

    // SEC-008 Isolation: Admin B sees ONLY Org B members (zero Org A users)
    const orgBUsers = await asAdminB.query(
      api.userAdministration.listUsersWithRoles,
      {},
    );
    const orgBEmails = orgBUsers.map((u) => u.email);
    expect(orgBEmails).toContain("admin.b@orgb.test");
    expect(orgBEmails).toContain("emp.b@orgb.test");
    expect(orgBEmails).not.toContain("admin.a@orga.test");
    expect(orgBEmails).not.toContain("emp.a@orga.test");

    // SEC-008 (reports:listRecentReports): scoped to workspace members, cross-tenant blocked
    await asAdminA.mutation(api.reports.recordReportExecution, {
      workspaceId: fx.orgA,
      reportId: "sal_reg",
      reportName: "Salary Register",
      category: "Payroll",
      parameters: "{}",
      format: "PDF",
      rowCount: 10,
      fileSizeKb: 42,
    });

    const recentA = await asEmpA.query(api.reports.listRecentReports, {
      workspaceId: fx.orgA,
    });
    expect(recentA.length).toBe(1);
    expect(recentA[0]?.generatedByName).toBe("Admin A");

    await expect(
      asEmpB.query(api.reports.listRecentReports, { workspaceId: fx.orgA }),
    ).rejects.toThrow(/Forbidden/);
  });
});
