import { convexTest } from "convex-test";
import { expect, test, describe } from "bun:test";
import schema from "./schema";
import { api } from "./_generated/api";

const modules: Record<string, () => Promise<any>> = {
  "./adminHomepage.ts": () => import("./adminHomepage"),
  "./orgs.ts": () => import("./orgs"),
  "./sessions.ts": () => import("./sessions"),
  "./auditLog.ts": () => import("./auditLog"),
  "./counters.ts": () => import("./counters"),
  "./_generated/api.js": () => import("./_generated/api.js"),
  "./_generated/server.js": () => import("./_generated/server.js"),
};

async function seedAdminHomepageFixture(t: any) {
  return await t.run(async (ctx: any) => {
    const admin1 = await ctx.db.insert("users", {
      name: "Admin One",
      email: "admin1@test.com",
    });
    const member1 = await ctx.db.insert("users", {
      name: "Member One",
      email: "member1@test.com",
    });
    const outsider = await ctx.db.insert("users", {
      name: "Outsider Admin",
      email: "outsider@test.com",
    });

    const ws1 = await ctx.db.insert("workspaces", {
      name: "IndiaPay Corp",
      ownerId: admin1,
      createdAt: Date.now(),
    });
    const ws2 = await ctx.db.insert("workspaces", {
      name: "Other Corp",
      ownerId: outsider,
      createdAt: Date.now(),
    });

    await ctx.db.insert("members", {
      workspaceId: ws1,
      userId: admin1,
      role: "admin",
      status: "active",
      createdAt: Date.now(),
    });
    await ctx.db.insert("members", {
      workspaceId: ws1,
      userId: member1,
      role: "member",
      status: "active",
      createdAt: Date.now(),
    });
    await ctx.db.insert("members", {
      workspaceId: ws2,
      userId: outsider,
      role: "admin",
      status: "active",
      createdAt: Date.now(),
    });

    const sAdmin = await ctx.db.insert("authSessions", {
      userId: admin1,
      expirationTime: Date.now() + 3600_000,
    });
    const sMember = await ctx.db.insert("authSessions", {
      userId: member1,
      expirationTime: Date.now() + 3600_000,
    });
    const sOutsider = await ctx.db.insert("authSessions", {
      userId: outsider,
      expirationTime: Date.now() + 3600_000,
    });

    return { admin1, member1, outsider, ws1, ws2, sAdmin, sMember, sOutsider };
  });
}

describe("Admin Homepage Favourites CRUD & Security", () => {
  test("admin can add, duplicate-check, reorder, and remove favourites with persistence", async () => {
    const t = convexTest(schema, modules);
    const f = await seedAdminHomepageFixture(t);
    const asAdmin = t.withIdentity({ subject: `${f.admin1}|${f.sAdmin}` });

    // Default 4 favourites returned initially
    const initial = await asAdmin.query(api.adminHomepage.getFavourites, {
      workspaceId: f.ws1,
    });
    expect(initial.length).toBe(4);

    // Add "engage"
    const addRes = await asAdmin.mutation(api.adminHomepage.addFavourite, {
      workspaceId: f.ws1,
      moduleKey: "engage",
    });
    expect(addRes.success).toBe(true);

    const afterAdd = await asAdmin.query(api.adminHomepage.getFavourites, {
      workspaceId: f.ws1,
    });
    expect(afterAdd.length).toBe(5);
    expect(afterAdd.some((m) => m.key === "engage")).toBe(true);

    // Duplicate addition is idempotent
    const dupRes = await asAdmin.mutation(api.adminHomepage.addFavourite, {
      workspaceId: f.ws1,
      moduleKey: "engage",
    });
    expect((dupRes as any).alreadyExists).toBe(true);

    // Reorder: move "engage" to index 0
    await asAdmin.mutation(api.adminHomepage.reorderFavourites, {
      workspaceId: f.ws1,
      orderedKeys: [
        "engage",
        "add-employee",
        "process-payroll",
        "payroll-inputs",
        "reports",
      ],
    });
    const afterReorder = await asAdmin.query(api.adminHomepage.getFavourites, {
      workspaceId: f.ws1,
    });
    expect(afterReorder[0]?.key).toBe("engage");

    // Remove "engage"
    await asAdmin.mutation(api.adminHomepage.removeFavourite, {
      workspaceId: f.ws1,
      moduleKey: "engage",
    });
    const afterRemove = await asAdmin.query(api.adminHomepage.getFavourites, {
      workspaceId: f.ws1,
    });
    expect(afterRemove.length).toBe(4);
    expect(afterRemove.some((m) => m.key === "engage")).toBe(false);
  });

  test("rejects invalid module keys, ordinary members, cross-tenant outsiders, and revoked sessions", async () => {
    const t = convexTest(schema, modules);
    const f = await seedAdminHomepageFixture(t);
    const asAdmin = t.withIdentity({ subject: `${f.admin1}|${f.sAdmin}` });
    const asMember = t.withIdentity({ subject: `${f.member1}|${f.sMember}` });
    const asOutsider = t.withIdentity({
      subject: `${f.outsider}|${f.sOutsider}`,
    });

    await expect(
      asAdmin.mutation(api.adminHomepage.addFavourite, {
        workspaceId: f.ws1,
        moduleKey: "nonexistent-module",
      }),
    ).rejects.toThrow(/Invalid admin module/i);

    await expect(
      asMember.query(api.adminHomepage.getFavourites, { workspaceId: f.ws1 }),
    ).rejects.toThrow();

    await expect(
      asMember.mutation(api.adminHomepage.addFavourite, {
        workspaceId: f.ws1,
        moduleKey: "engage",
      }),
    ).rejects.toThrow();

    await expect(
      asOutsider.query(api.adminHomepage.getFavourites, {
        workspaceId: f.ws1,
      }),
    ).rejects.toThrow();

    // Revoke admin session
    await t.run(async (ctx) => {
      await ctx.db.delete(f.sAdmin);
    });
    await expect(
      asAdmin.query(api.adminHomepage.getFavourites, { workspaceId: f.ws1 }),
    ).rejects.toThrow(/revoked/i);
  });
});
