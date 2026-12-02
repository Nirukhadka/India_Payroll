import { convexTest } from "convex-test";
import { expect, test, describe } from "bun:test";
import schema from "./schema";
import { api } from "./_generated/api";

const modules: Record<string, () => Promise<any>> = {
  "./users.ts": () => import("./users"),
  "./leaves.ts": () => import("./leaves"),
  "./orgs.ts": () => import("./orgs"),
  "./sessions.ts": () => import("./sessions"),
  "./auditLog.ts": () => import("./auditLog"),
  "./counters.ts": () => import("./counters"),
  "./_generated/api.js": () => import("./_generated/api.js"),
  "./_generated/server.js": () => import("./_generated/server.js"),
};

async function seedStorageFixture(t: any) {
  return await t.run(async (ctx: any) => {
    const user1 = await ctx.db.insert("users", {
      name: "User One",
      email: "user1@test.com",
    });
    const user2 = await ctx.db.insert("users", {
      name: "User Two",
      email: "user2@test.com",
    });
    const admin = await ctx.db.insert("users", {
      name: "HR Admin",
      email: "admin@test.com",
    });

    const ws1 = await ctx.db.insert("workspaces", {
      name: "Workspace One",
      ownerId: admin,
      createdAt: Date.now(),
    });
    const ws2 = await ctx.db.insert("workspaces", {
      name: "Workspace Two",
      ownerId: user2,
      createdAt: Date.now(),
    });

    await ctx.db.insert("members", {
      workspaceId: ws1,
      userId: admin,
      role: "admin",
      status: "active",
      createdAt: Date.now(),
    });
    await ctx.db.insert("members", {
      workspaceId: ws1,
      userId: user1,
      role: "member",
      status: "active",
      createdAt: Date.now(),
    });
    await ctx.db.insert("members", {
      workspaceId: ws2,
      userId: user2,
      role: "admin",
      status: "active",
      createdAt: Date.now(),
    });

    const emp1 = await ctx.db.insert("employees", {
      workspaceId: ws1,
      userId: user1,
      firstName: "User",
      lastName: "One",
      email: "user1@test.com",
      status: "active",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    const s1 = await ctx.db.insert("authSessions", {
      userId: user1,
      expirationTime: Date.now() + 3600_000,
    });
    const s2 = await ctx.db.insert("authSessions", {
      userId: user2,
      expirationTime: Date.now() + 3600_000,
    });
    const sAdmin = await ctx.db.insert("authSessions", {
      userId: admin,
      expirationTime: Date.now() + 3600_000,
    });

    const validAvatar1 = await ctx.storage.store(
      new Blob([new Uint8Array([1, 2, 3])], { type: "image/png" }),
    );
    const validAvatar2 = await ctx.storage.store(
      new Blob([new Uint8Array([4, 5, 6])], { type: "image/jpeg" }),
    );
    const badTypeFile = await ctx.storage.store(
      new Blob(["<script>alert(1)</script>"], { type: "text/html" }),
    );
    await ctx.db.insert("files", {
      workspaceId: ws1,
      userId: user1,
      storageId: badTypeFile,
      name: "bad.html",
      contentType: "text/html",
      size: 25,
      createdAt: Date.now(),
    });
    const validLeavePdf = await ctx.storage.store(
      new Blob(["%PDF-1.4"], { type: "application/pdf" }),
    );
    const otherWsPdf = await ctx.storage.store(
      new Blob(["%PDF-1.4"], { type: "application/pdf" }),
    );
    await ctx.db.insert("files", {
      workspaceId: ws2,
      userId: user2,
      storageId: otherWsPdf,
      name: "other.pdf",
      contentType: "application/pdf",
      size: 8,
      createdAt: Date.now(),
    });

    return {
      user1,
      user2,
      admin,
      ws1,
      ws2,
      emp1,
      s1,
      s2,
      sAdmin,
      validAvatar1,
      validAvatar2,
      badTypeFile,
      validLeavePdf,
      otherWsPdf,
    };
  });
}

describe("H-03 Storage Ownership Extension (Avatars & Leave Attachments)", () => {
  test("avatar ownership: allows own valid image, rejects another user's avatar and disallowed types", async () => {
    const t = convexTest(schema, modules);
    const f = await seedStorageFixture(t);

    const asUser1 = t.withIdentity({ subject: `${f.user1}|${f.s1}` });
    const asUser2 = t.withIdentity({ subject: `${f.user2}|${f.s2}` });

    // User 1 sets their own valid PNG avatar
    await asUser1.mutation(api.users.updateUserImage, {
      imageId: f.validAvatar1,
    });

    // User 2 cannot set User 1's avatar storageId
    await expect(
      asUser2.mutation(api.users.updateUserImage, {
        imageId: f.validAvatar1,
      }),
    ).rejects.toThrow(/another user/i);

    // Disallowed file type (text/html) is rejected
    await expect(
      asUser1.mutation(api.users.updateUserImage, {
        imageId: f.badTypeFile,
      }),
    ).rejects.toThrow(/Invalid avatar file type/i);

    // Valid replacement continues to work
    await asUser1.mutation(api.users.updateUserImage, {
      imageId: f.validAvatar2,
    });
  });

  test("leave attachment ownership: allows own valid PDF, rejects cross-workspace file, and enforces HR/admin vs outsider retrieval", async () => {
    const t = convexTest(schema, modules);
    const f = await seedStorageFixture(t);

    const asUser1 = t.withIdentity({ subject: `${f.user1}|${f.s1}` });
    const asUser2 = t.withIdentity({ subject: `${f.user2}|${f.s2}` });
    const asAdmin = t.withIdentity({ subject: `${f.admin}|${f.sAdmin}` });

    // Employee cannot attach a file from another workspace
    await expect(
      asUser1.mutation(api.leaves.submitMyLeave, {
        workspaceId: f.ws1,
        leaveType: "sick",
        startDate: "2026-12-10",
        endDate: "2026-12-10",
        reason: "Medical",
        storageId: f.otherWsPdf,
      }),
    ).rejects.toThrow(/Forbidden/i);

    // Employee can attach their own valid PDF
    const res = await asUser1.mutation(api.leaves.submitMyLeave, {
      workspaceId: f.ws1,
      leaveType: "sick",
      startDate: "2026-12-10",
      endDate: "2026-12-10",
      reason: "Medical",
      storageId: f.validLeavePdf,
    });
    expect(res).toBeDefined();

    // Employee can retrieve their own attachment URL
    const ownUrl = await asUser1.query(api.leaves.getAttachmentUrl, {
      workspaceId: f.ws1,
      storageId: f.validLeavePdf,
    });
    expect(ownUrl).toBeTruthy();

    // HR/admin in ws1 can retrieve the attachment URL
    const adminUrl = await asAdmin.query(api.leaves.getAttachmentUrl, {
      workspaceId: f.ws1,
      storageId: f.validLeavePdf,
    });
    expect(adminUrl).toBeTruthy();

    // Outsider in ws2 cannot retrieve ws1 leave attachment
    await expect(
      asUser2.query(api.leaves.getAttachmentUrl, {
        workspaceId: f.ws1,
        storageId: f.validLeavePdf,
      }),
    ).rejects.toThrow();
  });
});
