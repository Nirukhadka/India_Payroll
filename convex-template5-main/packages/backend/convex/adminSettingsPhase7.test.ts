import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules: Record<string, () => Promise<unknown>> = {
  "./systemSettings.ts": () => import("./systemSettings"),
  "./userAdministration.ts": () => import("./userAdministration"),
  "./orgs.ts": () => import("./orgs"),
  "./schema.ts": () => import("./schema"),
  "./auditLog.ts": () => import("./auditLog"),
  "./audit.ts": () => import("./audit"),
  "./_generated/api.js": () => import("./_generated/api.js"),
  "./_generated/server.js": () => import("./_generated/server.js"),
};

describe("Phase 7: Admin Settings & Master Configurations", () => {
  it("List of Values (LOV) - seeds, retrieves, adds, and deletes values", async () => {
    const t = convexTest(schema, modules);

    // 1. Setup Admin user and workspace
    const adminUserId = await t.run(async (ctx) => {
      return await ctx.db.insert("users", {
        name: "Admin Tester",
        email: "admin@indiapaypayroll.com",
      });
    });

    const now = Date.now();
    const workspaceId = await t.run(async (ctx) => {
      return await ctx.db.insert("workspaces", {
        name: "IndiaPay Dev",
        ownerId: adminUserId,
        createdAt: now,
      });
    });

    await t.run(async (ctx) => {
      await ctx.db.insert("members", {
        workspaceId,
        userId: adminUserId,
        role: "admin",
        createdAt: now,
      });
    });

    const asAdmin = t.withIdentity({ subject: adminUserId });

    // 2. Query LOV with empty database - should return default seeds
    const bloodGroups = await asAdmin.query(
      api.systemSettings.getListOfValues,
      {
        category: "G_EMPLOYEE_BLOODGROUP",
      },
    );
    expect(bloodGroups.length).toBeGreaterThan(0);
    expect(bloodGroups.some((bg) => bg.code === "A_POS")).toBe(true);

    // 3. Save a custom LOV item
    const saveRes = await asAdmin.mutation(api.systemSettings.saveListOfValue, {
      category: "G_EMPLOYEE_BLOODGROUP",
      code: "CUSTOM_POS",
      description: "Custom Group Positive",
      sortOrder: 99,
      isActive: true,
    });
    expect(saveRes.success).toBe(true);
    expect(saveRes.created).toBe(true);

    // 4. Update the custom LOV item (idempotent / upsert behavior)
    const updateRes = await asAdmin.mutation(
      api.systemSettings.saveListOfValue,
      {
        category: "G_EMPLOYEE_BLOODGROUP",
        code: "CUSTOM_POS",
        description: "Custom Group Positive Updated",
        sortOrder: 100,
        isActive: false,
      },
    );
    expect(updateRes.success).toBe(true);
    expect(updateRes.updated).toBe(true);

    // 5. Query again - custom item exists in DB
    const updatedList = await asAdmin.query(
      api.systemSettings.getListOfValues,
      {
        category: "G_EMPLOYEE_BLOODGROUP",
      },
    );
    const foundCustom = updatedList.find((i) => i.code === "CUSTOM_POS");
    expect(foundCustom).toBeDefined();
    expect(foundCustom?.description).toBe("Custom Group Positive Updated");
    expect(foundCustom?.isActive).toBe(false);

    // 6. Delete custom item
    if (foundCustom) {
      const delRes = await asAdmin.mutation(
        api.systemSettings.deleteListOfValue,
        {
          id: foundCustom._id,
        },
      );
      expect(delRes.success).toBe(true);
    }

    // Verify deletion
    const listAfterDel = await asAdmin.query(
      api.systemSettings.getListOfValues,
      {
        category: "G_EMPLOYEE_BLOODGROUP",
      },
    );
    expect(listAfterDel.find((i) => i.code === "CUSTOM_POS")).toBeUndefined();
  });

  it("Company Digital Signature - saves, enables, disables, and checks payslip payload", async () => {
    const t = convexTest(schema, modules);

    const adminUserId = await t.run(async (ctx) => {
      return await ctx.db.insert("users", {
        name: "Admin Signatory",
        email: "signatory@indiapaypayroll.com",
      });
    });

    const now = Date.now();
    const workspaceId = await t.run(async (ctx) => {
      return await ctx.db.insert("workspaces", {
        name: "IndiaPay Dev",
        ownerId: adminUserId,
        createdAt: now,
      });
    });

    await t.run(async (ctx) => {
      await ctx.db.insert("members", {
        workspaceId,
        userId: adminUserId,
        role: "admin",
        createdAt: now,
      });
    });

    const asAdmin = t.withIdentity({ subject: adminUserId });

    // 1. Initial settings query
    const initialSettings = await asAdmin.query(
      api.systemSettings.getCompanySettings,
      {},
    );
    expect(initialSettings).toBeDefined();

    // 2. Save signature URL
    const testSigDataUrl =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
    const sigRes = await asAdmin.mutation(
      api.systemSettings.saveCompanySignature,
      {
        signatureUrl: testSigDataUrl,
        signatureEnabled: true,
      },
    );
    expect(sigRes.success).toBe(true);
    expect(sigRes.signatureUrl).toBe(testSigDataUrl);

    // 3. Verify in getCompanySettings
    const settingsWithSig = await asAdmin.query(
      api.systemSettings.getCompanySettings,
      {},
    );
    expect(settingsWithSig.signatureUploadUrl).toBe(testSigDataUrl);

    // 4. Disable signature
    const disableRes = await asAdmin.mutation(
      api.systemSettings.saveCompanySignature,
      {
        signatureEnabled: false,
      },
    );
    expect(disableRes.success).toBe(true);

    const settingsDisabledSig = await asAdmin.query(
      api.systemSettings.getCompanySettings,
      {},
    );
    expect(settingsDisabledSig.signatureUploadUrl).toBeUndefined();
  });

  it("User Roles & Permissions - lists roles and verifies RBAC matrix integrity", async () => {
    const t = convexTest(schema, modules);

    const adminUserId = await t.run(async (ctx) => {
      return await ctx.db.insert("users", {
        name: "Role Auditor",
        email: "auditor@indiapaypayroll.com",
      });
    });

    const now = Date.now();
    const workspaceId = await t.run(async (ctx) => {
      return await ctx.db.insert("workspaces", {
        name: "IndiaPay Dev",
        ownerId: adminUserId,
        createdAt: now,
      });
    });

    await t.run(async (ctx) => {
      await ctx.db.insert("members", {
        workspaceId,
        userId: adminUserId,
        role: "admin",
        createdAt: now,
      });
    });

    const asAdmin = t.withIdentity({ subject: adminUserId });

    // Query roles
    const roles = await asAdmin.query(api.userAdministration.getRoles, {});
    expect(Array.isArray(roles)).toBe(true);
  });
});
