import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import { decryptSecret, encryptSecret } from "./biometric";
import schema from "./schema";

const modules: Record<string, () => Promise<unknown>> = {
  "./systemSettings.ts": () => import("./systemSettings"),
  "./attendance.ts": () => import("./attendance"),
  "./orgs.ts": () => import("./orgs"),
  "./backend.ts": () => import("./backend"),
  "./loans.ts": () => import("./loans"),
  "./biometric.ts": () => import("./biometric"),
  "./rateLimit.ts": () => import("./rateLimit"),
  "./users.ts": () => import("./users"),
  "./reports.ts": () => import("./reports"),
  "./payrollReportsHelper.ts": () => import("./payrollReportsHelper"),
  "./reimbursements.ts": () => import("./reimbursements"),
  "./secureBackendFoundation.ts": () => import("./secureBackendFoundation"),
  "./files.ts": () => import("./files"),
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
    });
    const empUserA1 = await ctx.db.insert("users", {
      name: "Emp A1",
      email: "emp.a1@orga.test",
    });
    const empUserA2 = await ctx.db.insert("users", {
      name: "Emp A2",
      email: "emp.a2@orga.test",
    });
    const adminB = await ctx.db.insert("users", {
      name: "Admin B",
      email: "admin.b@orgb.test",
    });
    const empUserB1 = await ctx.db.insert("users", {
      name: "Emp B1",
      email: "emp.b1@orgb.test",
    });
    const multiAdmin = await ctx.db.insert("users", {
      name: "Multi Admin",
      email: "multi@test.local",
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

    return {
      adminA,
      empUserA1,
      empUserA2,
      adminB,
      empUserB1,
      multiAdmin,
      orgA,
      orgB,
      empA1,
      empA2,
    };
  });
}

describe("P1 Batch 2 Security Remediation", () => {
  it("systemSettings (32 remaining functions): enforces auth, admin role, and cross-tenant isolation", async () => {
    const t = convexTest(schema, modules);
    const fx = await seedTwoOrgs(t);

    const asAdminA = t.withIdentity({ subject: fx.adminA });
    const asEmpA1 = t.withIdentity({ subject: fx.empUserA1 });
    const asAdminB = t.withIdentity({ subject: fx.adminB });
    const asMulti = t.withIdentity({ subject: fx.multiAdmin });

    // Unauthenticated
    await expect(
      t.query(api.systemSettings.getPayrollPreferences, {}),
    ).rejects.toThrow(/Unauthorized/);
    await expect(
      t.query(api.systemSettings.getIntegrationConnectors, {}),
    ).rejects.toThrow(/Unauthorized/);
    await expect(
      t.query(api.systemSettings.getEmployeePositions, {}),
    ).rejects.toThrow(/Unauthorized/);

    // Employee blocked
    await expect(
      asEmpA1.query(api.systemSettings.getPayrollPreferences, {}),
    ).rejects.toThrow(/Forbidden/);
    await expect(
      asEmpA1.mutation(api.systemSettings.saveEmployeePosition, {
        code: "HACK",
        title: "Hacker",
        department: "Eng",
        level: "L9",
        isActive: true,
      }),
    ).rejects.toThrow(/Forbidden/);

    // Multi-admin without explicit workspaceId rejected; cross-tenant Admin B on Org A rejected
    await expect(
      asMulti.query(api.systemSettings.getPayrollPreferences, {}),
    ).rejects.toThrow(/Ambiguous workspace/);
    await expect(
      asAdminB.query(api.systemSettings.getPayrollPreferences, {
        workspaceId: fx.orgA,
      }),
    ).rejects.toThrow(/Forbidden/);

    // Positive: Admin A works
    const prefs = await asAdminA.query(
      api.systemSettings.getPayrollPreferences,
      {},
    );
    expect(prefs).toBeDefined();
    const savedPos = await asAdminA.mutation(
      api.systemSettings.saveEmployeePosition,
      {
        code: "SWE",
        title: "Software Engineer",
        department: "Engineering",
        level: "L3",
        isActive: true,
      },
    );
    expect(savedPos.success).toBe(true);
  });

  it("NEW-004 (attendance:assignShift): enforces admin auth and ignores spoofed createdById", async () => {
    const t = convexTest(schema, modules);
    const fx = await seedTwoOrgs(t);
    const asAdminA = t.withIdentity({ subject: fx.adminA });
    const asEmpA1 = t.withIdentity({ subject: fx.empUserA1 });
    const asAdminB = t.withIdentity({ subject: fx.adminB });

    const shiftId = await asAdminA.mutation(api.attendance.createShift, {
      workspaceId: fx.orgA,
      name: "Day Shift",
      code: "DAY",
      startTime: "09:00",
      endTime: "18:00",
      isOvernight: false,
    });

    await expect(
      t.mutation(api.attendance.assignShift, {
        workspaceId: fx.orgA,
        employeeId: fx.empA1,
        shiftId,
        effectiveFrom: "2026-12-01",
      }),
    ).rejects.toThrow(/Not authenticated/);

    await expect(
      asEmpA1.mutation(api.attendance.assignShift, {
        workspaceId: fx.orgA,
        employeeId: fx.empA1,
        shiftId,
        effectiveFrom: "2026-12-01",
      }),
    ).rejects.toThrow(/Forbidden/);

    await expect(
      asAdminB.mutation(api.attendance.assignShift, {
        workspaceId: fx.orgA,
        employeeId: fx.empA1,
        shiftId,
        effectiveFrom: "2026-12-01",
      }),
    ).rejects.toThrow(/Forbidden/);

    const assignmentId = await asAdminA.mutation(api.attendance.assignShift, {
      workspaceId: fx.orgA,
      employeeId: fx.empA1,
      shiftId,
      effectiveFrom: "2026-12-01",
      createdById: fx.empUserA1, // spoofed
    });
    const doc = await t.run(async (ctx) => ctx.db.get(assignmentId));
    expect(doc?.createdById).toBe(fx.adminA);
  });

  it("SEC-002 (orgs:migrateOwnerRolesToAdmin): strictly scoped to authorized workspace", async () => {
    const t = convexTest(schema, modules);
    const fx = await seedTwoOrgs(t);
    const now = Date.now();

    const { ownerMemberB } = await t.run(async (ctx) => {
      const uA = await ctx.db.insert("users", {
        name: "Legacy Owner A",
        email: "legacy.a@orga.test",
      });
      await ctx.db.insert("members", {
        workspaceId: fx.orgA,
        userId: uA,
        role: "owner",
        status: "active",
        createdAt: now,
      });
      const uB = await ctx.db.insert("users", {
        name: "Legacy Owner B",
        email: "legacy.b@orgb.test",
      });
      const mB = await ctx.db.insert("members", {
        workspaceId: fx.orgB,
        userId: uB,
        role: "owner",
        status: "active",
        createdAt: now,
      });
      return { ownerMemberB: mB };
    });

    const asAdminA = t.withIdentity({ subject: fx.adminA });
    const asMulti = t.withIdentity({ subject: fx.multiAdmin });
    const asAdminB = t.withIdentity({ subject: fx.adminB });

    await expect(
      asMulti.mutation(api.orgs.migrateOwnerRolesToAdmin, {}),
    ).rejects.toThrow(/Ambiguous workspace/);
    await expect(
      asAdminB.mutation(api.orgs.migrateOwnerRolesToAdmin, {
        workspaceId: fx.orgA,
      }),
    ).rejects.toThrow(/Forbidden/);

    const res = await asAdminA.mutation(api.orgs.migrateOwnerRolesToAdmin, {
      workspaceId: fx.orgA,
    });
    expect(res.migratedMembersCount).toBe(1);

    // Org B owner must remain untouched
    const bDoc = await t.run(async (ctx) => ctx.db.get(ownerMemberB));
    expect(bDoc?.role).toBe("owner");
  });

  it("NEW-005 (backend:callBackend): blocks non-admins and path traversal", async () => {
    const t = convexTest(schema, modules);
    const fx = await seedTwoOrgs(t);
    const asEmpA1 = t.withIdentity({ subject: fx.empUserA1 });
    const asAdminA = t.withIdentity({ subject: fx.adminA });

    await expect(
      t.action(api.backend.callBackend, { path: "/api/test" }),
    ).rejects.toThrow(/Not authenticated/);

    await expect(
      asEmpA1.action(api.backend.callBackend, {
        workspaceId: fx.orgA,
        path: "/api/test",
      }),
    ).rejects.toThrow(/Forbidden/);

    await expect(
      asAdminA.action(api.backend.callBackend, {
        workspaceId: fx.orgA,
        path: "/../internal/secret",
      }),
    ).rejects.toThrow(/Invalid or disallowed/);
  });

  it("NEW-006 (loans:getLoanDetails) & SEC-005 (reports, reimbursements, secureBackendFoundation): prevents horizontal & cross-tenant IDOR", async () => {
    const t = convexTest(schema, modules);
    const fx = await seedTwoOrgs(t);

    const asAdminA = t.withIdentity({ subject: fx.adminA });
    const asEmpA1 = t.withIdentity({ subject: fx.empUserA1 });
    const asEmpA2 = t.withIdentity({ subject: fx.empUserA2 });
    const asAdminB = t.withIdentity({ subject: fx.adminB });

    const loanId = await asAdminA.mutation(
      api.secureBackendFoundation.createLoanRecord,
      {
        workspaceId: fx.orgA,
        employeeId: fx.empA1,
        loanType: "Personal",
        principalAmount: 50000,
        interestRatePercent: 10,
        tenureMonths: 12,
      },
    );

    const claimId = await asEmpA1.mutation(
      api.secureBackendFoundation.submitReimbursementClaim,
      {
        workspaceId: fx.orgA,
        employeeId: fx.empA1,
        claimType: "Travel",
        claimAmount: 2500,
        expenseDate: "2026-11-25",
        description: "Client visit",
        isTaxExempt: true,
      },
    );

    // Employee A2 cannot submit claim for Employee A1 or view A1's loan/claim details
    await expect(
      asEmpA2.mutation(api.secureBackendFoundation.submitReimbursementClaim, {
        workspaceId: fx.orgA,
        employeeId: fx.empA1,
        claimType: "Travel",
        claimAmount: 1000,
        expenseDate: "2026-11-25",
        description: "Impersonated",
        isTaxExempt: false,
      }),
    ).rejects.toThrow(/Forbidden/);

    await expect(
      asEmpA2.query(api.loans.getLoanDetails, {
        workspaceId: fx.orgA,
        loanId,
      }),
    ).rejects.toThrow(/Forbidden/);

    await expect(
      asAdminB.query(api.loans.getLoanDetails, {
        workspaceId: fx.orgA,
        loanId,
      }),
    ).rejects.toThrow(/Forbidden/);

    await expect(
      asEmpA2.query(api.reimbursements.getClaimDetails, {
        workspaceId: fx.orgA,
        claimId,
      }),
    ).rejects.toThrow(/Forbidden/);

    // Employee A2 listing loans/claims sees 0 of A1's records; A1 sees own 1 record
    const a2Loans = await asEmpA2.query(
      api.secureBackendFoundation.listWorkspaceLoans,
      { workspaceId: fx.orgA },
    );
    expect(a2Loans.length).toBe(0);

    const a1Claims = await asEmpA1.query(
      api.reimbursements.listWorkspaceClaims,
      { workspaceId: fx.orgA },
    );
    expect(a1Claims.length).toBe(1);

    // Positive: Owner A1 & Admin A can view loan and claim details
    const ownLoan = await asEmpA1.query(api.loans.getLoanDetails, {
      workspaceId: fx.orgA,
      loanId,
    });
    expect(ownLoan.loan._id).toBe(loanId);

    const ownClaim = await asEmpA1.query(api.reimbursements.getClaimDetails, {
      workspaceId: fx.orgA,
      claimId,
    });
    expect(ownClaim.claim._id).toBe(claimId);

    // SEC-005 (reports:generateReportData): Employee blocked from workspace salary_register & other emp
    await expect(
      asEmpA1.query(api.reports.generateReportData, {
        workspaceId: fx.orgA,
        reportId: "salary_register",
      }),
    ).rejects.toThrow(/Forbidden/);
    await expect(
      asEmpA1.query(api.reports.generateReportData, {
        workspaceId: fx.orgA,
        reportId: "loan_summary",
        employeeId: fx.empA2,
      }),
    ).rejects.toThrow(/Forbidden/);

    const adminSalReport = await asAdminA.query(api.reports.generateReportData, {
      workspaceId: fx.orgA,
      reportId: "salary_register",
    });
    expect(Array.isArray(adminSalReport)).toBe(true);
  });

  it("SEC-006 (files): validates upload metadata, scopes member file listings, and verifies signer membership", async () => {
    const t = convexTest(schema, modules);
    const fx = await seedTwoOrgs(t);

    const asAdminA = t.withIdentity({ subject: fx.adminA });
    const asEmpA1 = t.withIdentity({ subject: fx.empUserA1 });
    const asEmpA2 = t.withIdentity({ subject: fx.empUserA2 });

    const storageId = await t.run(async (ctx) =>
      ctx.storage.store(new Blob(["pdf-bytes"], { type: "application/pdf" })),
    );

    // Reject unsafe contentType & oversized file
    await expect(
      asEmpA1.mutation(api.files.saveFile, {
        workspaceId: fx.orgA,
        storageId,
        name: "xss.html",
        size: 100,
        contentType: "text/html",
      }),
    ).rejects.toThrow(/unsafe file content type/);

    await expect(
      asEmpA1.mutation(api.files.saveFile, {
        workspaceId: fx.orgA,
        storageId,
        name: "huge.pdf",
        size: 30 * 1024 * 1024,
        contentType: "application/pdf",
      }),
    ).rejects.toThrow(/Invalid file size/);

    // Positive: Emp A1 saves valid PDF
    const fileId = await asEmpA1.mutation(api.files.saveFile, {
      workspaceId: fx.orgA,
      storageId,
      name: "offer.pdf",
      size: 1024,
      contentType: "application/pdf",
    });

    // Emp A2 cannot see Emp A1's file in list; Admin A can see it
    const a2Files = await asEmpA2.query(api.files.list, {
      workspaceId: fx.orgA,
    });
    expect(a2Files.length).toBe(0);

    const adminFiles = await asAdminA.query(api.files.list, {
      workspaceId: fx.orgA,
    });
    expect(adminFiles.length).toBe(1);

    // requestESignature rejects external Org B signer; accepts Org A member
    await expect(
      asAdminA.mutation(api.files.requestESignature, {
        workspaceId: fx.orgA,
        fileId,
        signerUserId: fx.empUserB1,
      }),
    ).rejects.toThrow(/not an active member/);

    const reqRes = await asAdminA.mutation(api.files.requestESignature, {
      workspaceId: fx.orgA,
      fileId,
      signerUserId: fx.empUserA1,
    });
    expect(reqRes.success).toBe(true);
  });

  it("NEW-010 (biometric): fails closed when BIOMETRIC_ENCRYPTION_KEY is missing or short, and encrypts/decrypts with valid key", async () => {
    const prev = process.env.BIOMETRIC_ENCRYPTION_KEY;
    try {
      delete process.env.BIOMETRIC_ENCRYPTION_KEY;
      await expect(encryptSecret("device-secret")).rejects.toThrow(
        /BIOMETRIC_ENCRYPTION_KEY must be configured/,
      );
      process.env.BIOMETRIC_ENCRYPTION_KEY = "short-key";
      await expect(encryptSecret("device-secret")).rejects.toThrow(
        /BIOMETRIC_ENCRYPTION_KEY must be configured/,
      );
      process.env.BIOMETRIC_ENCRYPTION_KEY =
        prev || "test-biometric-encryption-key-32-bytes";
      const enc = await encryptSecret("device-secret");
      expect(enc.ciphertext).toBeTruthy();
      expect(enc.iv).toBeTruthy();
      const dec = await decryptSecret(enc.ciphertext, enc.iv);
      expect(dec).toBe("device-secret");
    } finally {
      if (prev === undefined) {
        delete process.env.BIOMETRIC_ENCRYPTION_KEY;
      } else {
        process.env.BIOMETRIC_ENCRYPTION_KEY = prev;
      }
    }
  });

  it("NEW-003 (users:changeUserPassword): rejects unauthenticated, weak, mismatched, and wrong current password", async () => {
    const t = convexTest(schema, modules);
    const fx = await seedTwoOrgs(t);
    const asEmpA1 = t.withIdentity({ subject: fx.empUserA1 });

    await expect(
      t.action(api.users.changeUserPassword, {
        currentPassword: "OldPassword1",
        newPassword: "NewPassword1",
        confirmPassword: "NewPassword1",
      }),
    ).rejects.toThrow(/Unauthorized/);

    await expect(
      asEmpA1.action(api.users.changeUserPassword, {
        currentPassword: "OldPassword1",
        newPassword: "NewPassword1",
        confirmPassword: "DifferentPassword1",
      }),
    ).rejects.toThrow(/do not match/);

    await expect(
      asEmpA1.action(api.users.changeUserPassword, {
        currentPassword: "OldPassword1",
        newPassword: "weak",
        confirmPassword: "weak",
      }),
    ).rejects.toThrow(/at least 8 characters/);

    // Wrong / missing password credential in authAccounts must fail
    await expect(
      asEmpA1.action(api.users.changeUserPassword, {
        currentPassword: "WrongPassword1",
        newPassword: "NewPassword1",
        confirmPassword: "NewPassword1",
      }),
    ).rejects.toThrow(/Current password is incorrect/);
  });

  it("SEC-006 (files): enforces workspace_policy visibility, confidential owner isolation, and magic-byte validation", async () => {
    const t = convexTest(schema, modules);
    const fx = await seedTwoOrgs(t);
    const asAdminA = t.withIdentity({ subject: fx.adminA });
    const asEmpA1 = t.withIdentity({ subject: fx.empUserA1 });
    const asEmpA2 = t.withIdentity({ subject: fx.empUserA2 });
    const asAdminB = t.withIdentity({ subject: fx.adminB });

    const storePdf = async () =>
      t.run(async (ctx) =>
        ctx.storage.store(new Blob([new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34])], { type: "application/pdf" })),
      );
    const storeExe = async () =>
      t.run(async (ctx) =>
        ctx.storage.store(new Blob([new Uint8Array([0x4d, 0x5a, 0x90, 0x00])], { type: "application/pdf" })),
      );

    // Employee cannot publish a workspace policy
    const empStorageId = await storePdf();
    await expect(
      asEmpA1.mutation(api.files.saveFile, {
        workspaceId: fx.orgA,
        storageId: empStorageId,
        name: "fake-policy.pdf",
        size: 100,
        contentType: "application/pdf",
        visibility: "workspace_policy",
      }),
    ).rejects.toThrow(/Forbidden|Admin/i);

    // Employee saves own private confidential document
    await asEmpA1.mutation(api.files.saveFile, {
      workspaceId: fx.orgA,
      storageId: empStorageId,
      name: "empA1-tax-declaration.pdf",
      size: 100,
      contentType: "application/pdf",
      visibility: "private",
      magicBytesHex: "255044462d312e34",
    });

    // Employee A2 saves own private document
    const emp2StorageId = await storePdf();
    await asEmpA2.mutation(api.files.saveFile, {
      workspaceId: fx.orgA,
      storageId: emp2StorageId,
      name: "empA2-offer-letter.pdf",
      size: 100,
      contentType: "application/pdf",
    });

    // Admin A publishes an Org A workspace policy via saveValidatedFile (action checks real storage magic bytes)
    const policyStorageId = await storePdf();
    await asAdminA.action(api.files.saveValidatedFile, {
      workspaceId: fx.orgA,
      storageId: policyStorageId,
      name: "Leave Handbook 2026.pdf",
      size: 8,
      contentType: "application/pdf",
      visibility: "workspace_policy",
    });

    // Admin B publishes an Org B workspace policy
    const orgBStorageId = await storePdf();
    await asAdminB.action(api.files.saveValidatedFile, {
      workspaceId: fx.orgB,
      storageId: orgBStorageId,
      name: "Org B Policy.pdf",
      size: 8,
      contentType: "application/pdf",
      visibility: "workspace_policy",
    });

    // Executable masquerading as PDF is rejected and deleted by saveValidatedFile
    const exeStorageId = await storeExe();
    await expect(
      asEmpA1.action(api.files.saveValidatedFile, {
        workspaceId: fx.orgA,
        storageId: exeStorageId,
        name: "malware.pdf",
        size: 4,
        contentType: "application/pdf",
      }),
    ).rejects.toThrow(/signature validation failed/i);

    // Employee A1 sees own private file + Org A published policy, NOT A2's private file or Org B policy
    const empA1List = await asEmpA1.query(api.files.list, { workspaceId: fx.orgA });
    const empA1Names = empA1List.map((f: any) => f.name);
    expect(empA1Names).toContain("empA1-tax-declaration.pdf");
    expect(empA1Names).toContain("Leave Handbook 2026.pdf");
    expect(empA1Names).not.toContain("empA2-offer-letter.pdf");
    expect(empA1Names).not.toContain("Org B Policy.pdf");

    // Admin A sees all Org A files, not Org B
    const adminAList = await asAdminA.query(api.files.list, { workspaceId: fx.orgA });
    const adminANames = adminAList.map((f: any) => f.name);
    expect(adminANames).toContain("empA1-tax-declaration.pdf");
    expect(adminANames).toContain("empA2-offer-letter.pdf");
    expect(adminANames).toContain("Leave Handbook 2026.pdf");
    expect(adminANames).not.toContain("Org B Policy.pdf");

    // Cross-tenant access blocked
    await expect(
      asAdminB.query(api.files.list, { workspaceId: fx.orgA }),
    ).rejects.toThrow();
  });

  it("SEC-004 (rateLimit): enforces distributed per-user quota in Convex", async () => {
    const t = convexTest(schema, modules);
    const fx = await seedTwoOrgs(t);
    const asEmpA1 = t.withIdentity({ subject: fx.empUserA1 });
    const asEmpA2 = t.withIdentity({ subject: fx.empUserA2 });

    // Unauthenticated rejected
    await expect(
      t.mutation(api.rateLimit.consumeAiAssistantRateLimit, {}),
    ).rejects.toThrow(/Unauthenticated/i);

    for (let i = 0; i < 20; i++) {
      const res = await asEmpA1.mutation(api.rateLimit.consumeAiAssistantRateLimit, {});
      expect(res.allowed).toBe(true);
    }
    const blocked = await asEmpA1.mutation(api.rateLimit.consumeAiAssistantRateLimit, {});
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);

    // Different user has independent quota
    const otherUserRes = await asEmpA2.mutation(api.rateLimit.consumeAiAssistantRateLimit, {});
    expect(otherUserRes.allowed).toBe(true);
    expect(otherUserRes.remaining).toBe(19);
  });
});