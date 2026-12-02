import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules: Record<string, () => Promise<unknown>> = {
  "./userAdministration.ts": () => import("./userAdministration"),
  "./systemSettings.ts": () => import("./systemSettings"),
  "./leaves.ts": () => import("./leaves"),
  "./users.ts": () => import("./users"),
  "./employees.ts": () => import("./employees"),
  "./orgs.ts": () => import("./orgs"),
  "./auditLog.ts": () => import("./auditLog"),
  "./audit.ts": () => import("./audit"),
  "./counters.ts": () => import("./counters"),
  "./notifications.ts": () => import("./notifications"),
  "./schema.ts": () => import("./schema"),
  "./_generated/api.js": () => import("./_generated/api.js"),
  "./_generated/server.js": () => import("./_generated/server.js"),
};

async function seedTwoOrgs(t: ReturnType<typeof convexTest>) {
  const now = Date.now();
  return await t.run(async (ctx) => {
    const adminA = await ctx.db.insert("users", {
      name: "Admin A",
      email: "admin.a@orga.test",
      emailVerificationTime: now,
    });
    const empUserA1 = await ctx.db.insert("users", {
      name: "Employee A1",
      email: "emp.a1@orga.test",
      emailVerificationTime: now,
    });
    const empUserA2 = await ctx.db.insert("users", {
      name: "Employee A2",
      email: "emp.a2@orga.test",
      emailVerificationTime: now,
    });
    const adminB = await ctx.db.insert("users", {
      name: "Admin B",
      email: "admin.b@orgb.test",
      emailVerificationTime: now,
    });
    const empUserB1 = await ctx.db.insert("users", {
      name: "Employee B1",
      email: "emp.b1@orgb.test",
      emailVerificationTime: now,
    });

    // Org A is inserted first (would be workspaces.first())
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
      userId: empUserA1,
      role: "member",
      status: "active",
      createdAt: now,
    });
    await ctx.db.insert("members", {
      workspaceId: orgA,
      userId: empUserA2,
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
      userId: empUserB1,
      role: "member",
      status: "active",
      createdAt: now,
    });

    const empA1 = await ctx.db.insert("employees", {
      workspaceId: orgA,
      userId: empUserA1,
      firstName: "Emp",
      lastName: "A1",
      email: "emp.a1@orga.test",
      status: "active",
      createdAt: now,
      updatedAt: now,
    });
    const empA2 = await ctx.db.insert("employees", {
      workspaceId: orgA,
      userId: empUserA2,
      firstName: "Emp",
      lastName: "A2",
      email: "emp.a2@orga.test",
      status: "active",
      createdAt: now,
      updatedAt: now,
    });
    const unlinkedEmpA = await ctx.db.insert("employees", {
      workspaceId: orgA,
      firstName: "Target",
      lastName: "Executive",
      email: "exec.target@orga.test",
      status: "active",
      createdAt: now,
      updatedAt: now,
    });

    const storageIdA = await ctx.storage.store(
      new Blob(["confidential-medical-cert-org-a"], { type: "text/plain" }),
    );
    const leaveA1 = await ctx.db.insert("leaveRequests", {
      workspaceId: orgA,
      employeeId: empA1,
      leaveType: "sick",
      startDate: "2026-11-20",
      endDate: "2026-11-21",
      daysCount: 2,
      reason: "Medical",
      status: "pending",
      storageId: storageIdA,
      createdAt: now,
      updatedAt: now,
    });

    const roleA = await ctx.db.insert("userAdminRoles", {
      workspaceId: orgA,
      roleKey: "payroll_viewer_a",
      name: "Payroll Viewer A",
      isSystem: false,
      lastUpdatedOn: "30 Nov 2026 @ 10:00:00",
      permissions: {
        payroll: { view: true, write: false, approve: false },
        attendance: { view: false, write: false, approve: false },
        employees: { view: false, write: false, approve: false },
        leaves: { view: false, write: false, approve: false },
        claims: { view: false, write: false, approve: false },
        reports: { view: true, export: false },
        settings: { view: false, write: false },
      },
      createdAt: now,
      updatedAt: now,
    });

    const lovA = await ctx.db.insert("systemListOfValues", {
      workspaceId: orgA,
      category: "Department",
      code: "ENG",
      description: "Engineering",
      isSystem: false,
      isActive: true,
      updatedAt: now,
    });
    const bankBranchA = await ctx.db.insert("systemBankBranches", {
      workspaceId: orgA,
      bankName: "HDFC Bank",
      branchName: "Koramangala",
      ifscCode: "HDFC0000123",
      isActive: true,
      updatedAt: now,
    });
    const companyBankA = await ctx.db.insert("systemCompanyBanks", {
      workspaceId: orgA,
      bankName: "HDFC Bank",
      branchName: "Koramangala",
      ifscCode: "HDFC0000123",
      accountNumber: "1234567890",
      accountType: "Current",
      isPrimary: false,
      status: "Active",
      updatedAt: now,
    });
    const empSeriesA = await ctx.db.insert("systemEmployeeNoSeries", {
      workspaceId: orgA,
      seriesName: "Contractor",
      prefix: "CON-",
      currentSerial: 1,
      startingNumber: 1,
      digitCount: 3,
      format: "CON-001",
      isDefault: false,
      isManualEntryAllowed: false,
      isDisabled: false,
      updatedAt: now,
    });

    return {
      adminA,
      empUserA1,
      empUserA2,
      adminB,
      empUserB1,
      orgA,
      orgB,
      empA1,
      empA2,
      unlinkedEmpA,
      storageIdA,
      leaveA1,
      roleA,
      lovA,
      bankBranchA,
      companyBankA,
      empSeriesA,
    };
  });
}

describe("P0 Security Remediation (SEC-001, SEC-003, NEW-001, NEW-002)", () => {
  it("SEC-001: blocks employee self-admin promotion and cross-tenant role mutations while preserving Admin operations", async () => {
    const t = convexTest(schema, modules);
    const fx = await seedTwoOrgs(t);

    const asAdminA = t.withIdentity({ subject: fx.adminA });
    const asEmpA1 = t.withIdentity({ subject: fx.empUserA1 });
    const asAdminB = t.withIdentity({ subject: fx.adminB });

    // Negative: Employee A1 cannot self-promote or mutate roles/mappings
    await expect(
      asEmpA1.mutation(api.userAdministration.updateUserRole, {
        targetUserId: fx.empUserA1,
        role: "admin",
      }),
    ).rejects.toThrow(/Forbidden/);

    await expect(
      asEmpA1.mutation(api.userAdministration.toggleUserStatus, {
        targetUserId: fx.adminA,
        status: "suspended",
      }),
    ).rejects.toThrow(/Forbidden/);

    await expect(
      asEmpA1.mutation(api.userAdministration.addRole, {
        name: "Rogue Role",
        permissions: {
          payroll: { view: true, write: true, approve: true },
          attendance: { view: true, write: true, approve: true },
          employees: { view: true, write: true, approve: true },
          leaves: { view: true, write: true, approve: true },
          claims: { view: true, write: true, approve: true },
          reports: { view: true, export: true },
          settings: { view: true, write: true },
        },
      }),
    ).rejects.toThrow(/Forbidden/);

    await expect(
      asEmpA1.mutation(api.userAdministration.deleteRole, {
        roleId: fx.roleA,
      }),
    ).rejects.toThrow(/Forbidden/);

    // Negative (Cross-tenant): Admin B cannot mutate Org A's role or Org A's user
    await expect(
      asAdminB.mutation(api.userAdministration.deleteRole, {
        roleId: fx.roleA,
      }),
    ).rejects.toThrow(/Forbidden/);

    await expect(
      asAdminB.mutation(api.userAdministration.updateUserRole, {
        targetUserId: fx.empUserA1,
        role: "admin",
      }),
    ).rejects.toThrow(/Target user is not a member of this workspace/);

    // Verify empUserA1 is still "member" in Org A
    const empA1Member = await t.run(async (ctx) =>
      ctx.db
        .query("members")
        .withIndex("by_user_workspace", (q) =>
          q.eq("userId", fx.empUserA1).eq("workspaceId", fx.orgA),
        )
        .unique(),
    );
    expect(empA1Member?.role).toBe("member");

    // Positive: Admin A can add, edit, and delete role + toggle user status in Org A
    const added = await asAdminA.mutation(api.userAdministration.addRole, {
      name: "HR Reviewer",
      permissions: {
        payroll: { view: true, write: false, approve: false },
        attendance: { view: true, write: false, approve: false },
        employees: { view: true, write: false, approve: false },
        leaves: { view: true, write: true, approve: false },
        claims: { view: false, write: false, approve: false },
        reports: { view: true, export: false },
        settings: { view: false, write: false },
      },
    });
    expect(added.success).toBe(true);

    const edited = await asAdminA.mutation(api.userAdministration.editRole, {
      roleId: added.roleId,
      name: "HR Reviewer Updated",
      permissions: {
        payroll: { view: true, write: false, approve: false },
        attendance: { view: true, write: false, approve: false },
        employees: { view: true, write: false, approve: false },
        leaves: { view: true, write: true, approve: true },
        claims: { view: false, write: false, approve: false },
        reports: { view: true, export: false },
        settings: { view: false, write: false },
      },
    });
    expect(edited.success).toBe(true);

    const deleted = await asAdminA.mutation(api.userAdministration.deleteRole, {
      roleId: added.roleId,
    });
    expect(deleted.success).toBe(true);
  });

  it("SEC-003: blocks unauthenticated and employee access to company settings & deletions while preserving Admin workflows", async () => {
    const t = convexTest(schema, modules);
    const fx = await seedTwoOrgs(t);

    const asAdminA = t.withIdentity({ subject: fx.adminA });
    const asEmpA1 = t.withIdentity({ subject: fx.empUserA1 });
    const asAdminB = t.withIdentity({ subject: fx.adminB });

    // Negative (Unauthenticated)
    await expect(t.query(api.systemSettings.getCompanySettings, {})).rejects.toThrow(
      /Unauthorized/,
    );
    await expect(
      t.mutation(api.systemSettings.deleteListOfValue, { id: fx.lovA }),
    ).rejects.toThrow(/Unauthorized/);
    await expect(
      t.mutation(api.systemSettings.deleteBankBranch, { id: fx.bankBranchA }),
    ).rejects.toThrow(/Unauthorized/);
    await expect(
      t.mutation(api.systemSettings.deleteCompanyBank, { id: fx.companyBankA }),
    ).rejects.toThrow(/Unauthorized/);
    await expect(
      t.mutation(api.systemSettings.deleteEmployeeNoSeries, { id: fx.empSeriesA }),
    ).rejects.toThrow(/Unauthorized/);

    // Negative (Employee)
    await expect(asEmpA1.query(api.systemSettings.getCompanySettings, {})).rejects.toThrow(
      /Forbidden/,
    );
    await expect(
      asEmpA1.mutation(api.systemSettings.updateCompanySettings, {
        companyName: "Hacked Corp",
        companyAddress: "Nowhere",
        country: "India",
        states: "Karnataka",
        industry: "IT",
        timezone: "Asia/Kolkata",
        currency: "INR",
      }),
    ).rejects.toThrow(/Forbidden/);
    await expect(
      asEmpA1.mutation(api.systemSettings.deleteListOfValue, { id: fx.lovA }),
    ).rejects.toThrow(/Forbidden/);

    // Negative (Cross-tenant Admin B cannot delete Org A records)
    await expect(
      asAdminB.mutation(api.systemSettings.deleteListOfValue, { id: fx.lovA }),
    ).rejects.toThrow(/Forbidden/);

    // Positive (Admin A can read, update, and delete Org A settings)
    const upd = await asAdminA.mutation(api.systemSettings.updateCompanySettings, {
      companyName: "Org A Technologies",
      companyAddress: "Bengaluru",
      country: "India",
      states: "Karnataka",
      industry: "Software",
      timezone: "Asia/Kolkata",
      currency: "INR",
      panNo: "AABCO1234A",
    });
    expect(upd.success).toBe(true);

    const gotA = await asAdminA.query(api.systemSettings.getCompanySettings, {});
    expect(gotA?.companyName).toBe("Org A Technologies");
    expect(gotA?.workspaceId).toBe(fx.orgA);

    // Admin B only sees Org B settings (never Org A's PAN/name)
    const gotB = await asAdminB.query(api.systemSettings.getCompanySettings, {});
    expect(gotB?.workspaceId).toBe(fx.orgB);
    expect(gotB?.companyName).not.toBe("Org A Technologies");

    const delLov = await asAdminA.mutation(api.systemSettings.deleteListOfValue, {
      id: fx.lovA,
    });
    expect(delLov.success).toBe(true);
  });

  it("NEW-001: prevents cross-tenant and cross-employee storage file reads in leaves:getAttachmentUrl", async () => {
    const t = convexTest(schema, modules);
    const fx = await seedTwoOrgs(t);

    const asAdminA = t.withIdentity({ subject: fx.adminA });
    const asEmpA1 = t.withIdentity({ subject: fx.empUserA1 });
    const asEmpA2 = t.withIdentity({ subject: fx.empUserA2 });
    const asEmpB1 = t.withIdentity({ subject: fx.empUserB1 });

    // Negative: Org B member cannot read Org A's storageId via Org B workspaceId
    await expect(
      asEmpB1.query(api.leaves.getAttachmentUrl, {
        workspaceId: fx.orgB,
        storageId: fx.storageIdA,
      }),
    ).rejects.toThrow(/Forbidden/);

    // Negative: Org A Employee A2 cannot read Employee A1's medical attachment
    await expect(
      asEmpA2.query(api.leaves.getAttachmentUrl, {
        workspaceId: fx.orgA,
        storageId: fx.storageIdA,
      }),
    ).rejects.toThrow(/Forbidden/);

    // Positive: Leave owner (Employee A1) and Org A Admin can retrieve the attachment URL
    const ownerUrl = await asEmpA1.query(api.leaves.getAttachmentUrl, {
      workspaceId: fx.orgA,
      storageId: fx.storageIdA,
    });
    expect(ownerUrl).toBeTruthy();

    const adminUrl = await asAdminA.query(api.leaves.getAttachmentUrl, {
      workspaceId: fx.orgA,
      storageId: fx.storageIdA,
    });
    expect(adminUrl).toBeTruthy();
  });

  it("NEW-002: clears emailVerificationTime on email change to prevent employee record hijack", async () => {
    const t = convexTest(schema, modules);
    const fx = await seedTwoOrgs(t);

    // Give empUserB1 membership in orgA to test intra-org hijack attempt after email change
    await t.run(async (ctx) => {
      await ctx.db.insert("members", {
        workspaceId: fx.orgA,
        userId: fx.empUserB1,
        role: "member",
        status: "active",
        createdAt: Date.now(),
      });
    });

    const asAttacker = t.withIdentity({ subject: fx.empUserB1 });
    const asEmpA1 = t.withIdentity({ subject: fx.empUserA1 });

    // Attacker changes their profile email to target unlinked executive email
    await asAttacker.mutation(api.users.updateProfileInfo, {
      email: "exec.target@orga.test",
    });

    // Attempting to claim unlinkedEmpA must fail because emailVerificationTime was cleared
    await expect(
      asAttacker.mutation(api.employees.linkMyAccount, {
        workspaceId: fx.orgA,
      }),
    ).rejects.toThrow(/not verified/);

    // Verify unlinkedEmpA remains unclaimed
    const targetEmp = await t.run(async (ctx) => ctx.db.get(fx.unlinkedEmpA));
    expect(targetEmp?.userId).toBeUndefined();

    // Positive: Updating non-email profile fields preserves verification and ESS access
    await asEmpA1.mutation(api.users.updateProfileInfo, {
      name: "Employee A1 Updated",
      timezone: "Asia/Kolkata",
    });
    const empA1User = await t.run(async (ctx) => ctx.db.get(fx.empUserA1));
    expect(empA1User?.emailVerificationTime).toBeDefined();

    const essProfile = await asEmpA1.query(api.employees.getMyProfile, {
      workspaceId: fx.orgA,
    });
    expect(essProfile?.email).toBe("emp.a1@orga.test");
  });

  it("1. Dual-membership workspace resolution: member in Org A + admin in Org B resolves Org B, never Org A", async () => {
    const t = convexTest(schema, modules);
    const fx = await seedTwoOrgs(t);

    // Seed Org A company settings so we can prove dualUser never sees Org A's PAN/name
    const asAdminA = t.withIdentity({ subject: fx.adminA });
    await asAdminA.mutation(api.systemSettings.updateCompanySettings, {
      companyName: "Org A Secret Corp",
      companyAddress: "Bengaluru",
      country: "India",
      states: "Karnataka",
      industry: "Tech",
      timezone: "Asia/Kolkata",
      currency: "INR",
      panNo: "AAAAA0000A",
    });

    // Dual-membership user: member in Org A (workspaces.first()), admin in Org B
    const dualUser = await t.run(async (ctx) => {
      const uid = await ctx.db.insert("users", {
        name: "Dual User",
        email: "dual@multi.test",
        emailVerificationTime: Date.now(),
      });
      await ctx.db.insert("members", {
        workspaceId: fx.orgA,
        userId: uid,
        role: "member",
        status: "active",
        createdAt: Date.now(),
      });
      await ctx.db.insert("members", {
        workspaceId: fx.orgB,
        userId: uid,
        role: "admin",
        status: "active",
        createdAt: Date.now(),
      });
      return uid;
    });

    const asDual = t.withIdentity({ subject: dualUser });

    // No-arg getCompanySettings must resolve Org B (where dualUser is admin), NOT Org A
    const settings = await asDual.query(api.systemSettings.getCompanySettings, {});
    expect(settings?.workspaceId).toBe(fx.orgB);
    expect(settings?.companyName).not.toBe("Org A Secret Corp");

    // No-arg addRole must insert the role into Org B, NOT Org A
    const roleRes = await asDual.mutation(api.userAdministration.addRole, {
      name: "Org B Auditor",
      permissions: {
        payroll: { view: true, write: false, approve: false },
        attendance: { view: true, write: false, approve: false },
        employees: { view: true, write: false, approve: false },
        leaves: { view: true, write: false, approve: false },
        claims: { view: false, write: false, approve: false },
        reports: { view: true, export: false },
        settings: { view: false, write: false },
      },
    });
    const createdRole = await t.run(async (ctx) => ctx.db.get(roleRes.roleId));
    expect(createdRole?.workspaceId).toBe(fx.orgB);
  });

  it("2. Owner and suspended Admin authorization across SEC-001, SEC-003, and NEW-001", async () => {
    const t = convexTest(schema, modules);
    const fx = await seedTwoOrgs(t);

    const { ownerA, suspendedAdminA } = await t.run(async (ctx) => {
      const ownerId = await ctx.db.insert("users", {
        name: "Owner A",
        email: "owner.a@orga.test",
        emailVerificationTime: Date.now(),
      });
      await ctx.db.insert("members", {
        workspaceId: fx.orgA,
        userId: ownerId,
        role: "owner",
        status: "active",
        createdAt: Date.now(),
      });

      const suspId = await ctx.db.insert("users", {
        name: "Suspended Admin A",
        email: "susp.admin@orga.test",
        emailVerificationTime: Date.now(),
      });
      await ctx.db.insert("members", {
        workspaceId: fx.orgA,
        userId: suspId,
        role: "admin",
        status: "suspended",
        createdAt: Date.now(),
      });

      return { ownerA: ownerId, suspendedAdminA: suspId };
    });

    const asOwnerA = t.withIdentity({ subject: ownerA });
    const asSuspendedA = t.withIdentity({ subject: suspendedAdminA });

    // Positive: Owner A has full admin privileges
    const cs = await asOwnerA.query(api.systemSettings.getCompanySettings, {});
    expect(cs?.workspaceId).toBe(fx.orgA);

    const roleAdd = await asOwnerA.mutation(api.userAdministration.addRole, {
      name: "Owner Created Role",
      permissions: {
        payroll: { view: true, write: false, approve: false },
        attendance: { view: false, write: false, approve: false },
        employees: { view: false, write: false, approve: false },
        leaves: { view: false, write: false, approve: false },
        claims: { view: false, write: false, approve: false },
        reports: { view: false, export: false },
        settings: { view: false, write: false },
      },
    });
    expect(roleAdd.success).toBe(true);

    const attUrl = await asOwnerA.query(api.leaves.getAttachmentUrl, {
      workspaceId: fx.orgA,
      storageId: fx.storageIdA,
    });
    expect(attUrl).toBeTruthy();

    // Negative: Suspended Admin A is rejected across all endpoints
    await expect(
      asSuspendedA.query(api.systemSettings.getCompanySettings, {}),
    ).rejects.toThrow(/Forbidden/);
    await expect(
      asSuspendedA.mutation(api.userAdministration.addRole, {
        name: "Suspended Role",
        permissions: {
          payroll: { view: true, write: false, approve: false },
          attendance: { view: false, write: false, approve: false },
          employees: { view: false, write: false, approve: false },
          leaves: { view: false, write: false, approve: false },
          claims: { view: false, write: false, approve: false },
          reports: { view: false, export: false },
          settings: { view: false, write: false },
        },
      }),
    ).rejects.toThrow(/Forbidden/);
    await expect(
      asSuspendedA.query(api.leaves.getAttachmentUrl, {
        workspaceId: fx.orgA,
        storageId: fx.storageIdA,
      }),
    ).rejects.toThrow(/Forbidden/);
  });

  it("3. addLinkedEmployee and removeLinkedEmployee authorization (positive Admin + negative Employee & cross-tenant)", async () => {
    const t = convexTest(schema, modules);
    const fx = await seedTwoOrgs(t);

    const asAdminA = t.withIdentity({ subject: fx.adminA });
    const asEmpA1 = t.withIdentity({ subject: fx.empUserA1 });
    const asAdminB = t.withIdentity({ subject: fx.adminB });

    // Negative: Employee A1 cannot link or unlink
    await expect(
      asEmpA1.mutation(api.userAdministration.addLinkedEmployee, {
        employeeId: fx.unlinkedEmpA,
        userId: fx.empUserA1,
        fromDate: "2026-11-01",
      }),
    ).rejects.toThrow(/Forbidden/);

    // Negative: Admin B cannot link Org A's employee
    await expect(
      asAdminB.mutation(api.userAdministration.addLinkedEmployee, {
        employeeId: fx.unlinkedEmpA,
        userId: fx.empUserB1,
        fromDate: "2026-11-01",
      }),
    ).rejects.toThrow(/Forbidden/);

    // Negative: Admin A cannot link an Org B user (non-member of Org A) to Org A's employee
    await expect(
      asAdminA.mutation(api.userAdministration.addLinkedEmployee, {
        employeeId: fx.unlinkedEmpA,
        userId: fx.empUserB1,
        fromDate: "2026-11-01",
      }),
    ).rejects.toThrow(/not a member/);

    // Positive: Admin A links Org A employee to Org A user
    const linked = await asAdminA.mutation(api.userAdministration.addLinkedEmployee, {
      employeeId: fx.unlinkedEmpA,
      userId: fx.empUserA2,
      fromDate: "2026-11-01",
    });
    expect(linked.success).toBe(true);

    // Negative: Employee A1 and Admin B cannot remove Org A's mapping
    await expect(
      asEmpA1.mutation(api.userAdministration.removeLinkedEmployee, {
        mappingId: linked.mappingId,
      }),
    ).rejects.toThrow(/Forbidden/);
    await expect(
      asAdminB.mutation(api.userAdministration.removeLinkedEmployee, {
        mappingId: linked.mappingId,
      }),
    ).rejects.toThrow(/Forbidden/);

    // Positive: Admin A can remove the mapping
    const removed = await asAdminA.mutation(
      api.userAdministration.removeLinkedEmployee,
      { mappingId: linked.mappingId },
    );
    expect(removed.success).toBe(true);
  });

  it("4. Company settings upload URL and cross-tenant deletion authorization", async () => {
    const t = convexTest(schema, modules);
    const fx = await seedTwoOrgs(t);

    const asAdminA = t.withIdentity({ subject: fx.adminA });
    const asEmpA1 = t.withIdentity({ subject: fx.empUserA1 });
    const asAdminB = t.withIdentity({ subject: fx.adminB });

    // Upload URL: unauthenticated & employee blocked; Admin A allowed
    await expect(
      t.mutation(api.systemSettings.generateCompanyUploadUrl, {}),
    ).rejects.toThrow(/Unauthorized/);
    await expect(
      asEmpA1.mutation(api.systemSettings.generateCompanyUploadUrl, {}),
    ).rejects.toThrow(/Forbidden/);
    const uploadUrl = await asAdminA.mutation(
      api.systemSettings.generateCompanyUploadUrl,
      {},
    );
    expect(uploadUrl).toBeTruthy();

    // Cross-tenant Admin B blocked from deleting Org A's BankBranch, CompanyBank, EmployeeNoSeries
    await expect(
      asAdminB.mutation(api.systemSettings.deleteBankBranch, {
        id: fx.bankBranchA,
      }),
    ).rejects.toThrow(/Forbidden/);
    await expect(
      asAdminB.mutation(api.systemSettings.deleteCompanyBank, {
        id: fx.companyBankA,
      }),
    ).rejects.toThrow(/Forbidden/);
    await expect(
      asAdminB.mutation(api.systemSettings.deleteEmployeeNoSeries, {
        id: fx.empSeriesA,
      }),
    ).rejects.toThrow(/Forbidden/);

    // Positive: Admin A can delete Org A's BankBranch, CompanyBank, EmployeeNoSeries
    expect(
      (
        await asAdminA.mutation(api.systemSettings.deleteBankBranch, {
          id: fx.bankBranchA,
        })
      ).success,
    ).toBe(true);
    expect(
      (
        await asAdminA.mutation(api.systemSettings.deleteCompanyBank, {
          id: fx.companyBankA,
        })
      ).success,
    ).toBe(true);
    expect(
      (
        await asAdminA.mutation(api.systemSettings.deleteEmployeeNoSeries, {
          id: fx.empSeriesA,
        })
      ).success,
    ).toBe(true);
  });

  it("5. Email re-verification allows linking after verification and blocks duplicate-email changes", async () => {
    const t = convexTest(schema, modules);
    const fx = await seedTwoOrgs(t);

    // Negative: Cannot change email to one already used by another user
    const asEmpA2 = t.withIdentity({ subject: fx.empUserA2 });
    await expect(
      asEmpA2.mutation(api.users.updateProfileInfo, {
        email: "emp.a1@orga.test",
      }),
    ).rejects.toThrow(/already in use/);

    // Positive: New unlinked user sets email -> unverified -> fails linkMyAccount -> verifies -> succeeds
    const newUserId = await t.run(async (ctx) => {
      const uid = await ctx.db.insert("users", {
        name: "New Joiner",
        email: "old.personal@test.com",
        emailVerificationTime: Date.now(),
      });
      await ctx.db.insert("members", {
        workspaceId: fx.orgA,
        userId: uid,
        role: "member",
        status: "active",
        createdAt: Date.now(),
      });
      return uid;
    });

    const asNewUser = t.withIdentity({ subject: newUserId });
    await asNewUser.mutation(api.users.updateProfileInfo, {
      email: "exec.target@orga.test",
    });

    await expect(
      asNewUser.mutation(api.employees.linkMyAccount, {
        workspaceId: fx.orgA,
      }),
    ).rejects.toThrow(/not verified/);

    // Simulate completing email verification
    await t.run(async (ctx) => {
      await ctx.db.patch(newUserId, { emailVerificationTime: Date.now() });
    });

    const linkedEmpId = await asNewUser.mutation(api.employees.linkMyAccount, {
      workspaceId: fx.orgA,
    });
    expect(linkedEmpId).toBe(fx.unlinkedEmpA);
  });
});
