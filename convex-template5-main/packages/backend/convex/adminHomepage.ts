import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireRole } from "./orgs";
import { requireActiveSession } from "./sessions";

export const ADMIN_FAVOURITE_MODULES = [
  {
    key: "add-employee",
    label: "Add Employee",
    href: "/admin/employee/admin-ops/add-employee",
    category: "employee",
  },
  {
    key: "employee-directory",
    label: "Employee Directory",
    href: "/admin/employee/main/directory",
    category: "employee",
  },
  {
    key: "process-payroll",
    label: "Process Payroll",
    href: "/admin/payroll/process",
    category: "payroll",
  },
  {
    key: "payroll-inputs",
    label: "Update Payroll Data",
    href: "/admin/payroll/inputs",
    category: "payroll",
  },
  {
    key: "fnf-settlement",
    label: "Full & Final (F&F)",
    href: "/admin/payroll/final-settlement",
    category: "payroll",
  },
  {
    key: "leave-management",
    label: "Leave Management",
    href: "/admin/leave/overview",
    category: "leave",
  },
  {
    key: "attendance",
    label: "Attendance",
    href: "/admin/attendance",
    category: "attendance",
  },
  {
    key: "reports",
    label: "Statutory Reports",
    href: "/admin/reports",
    category: "reports",
  },
  {
    key: "engage",
    label: "Engage",
    href: "/admin/engage",
    category: "engage",
  },
] as const;

const MODULE_MAP = new Map(ADMIN_FAVOURITE_MODULES.map((m) => [m.key, m]));
const DEFAULT_KEYS = [
  "add-employee",
  "process-payroll",
  "payroll-inputs",
  "reports",
];

export const getFavourites = query({
  args: { workspaceId: v.id("workspaces") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const rows = await ctx.db
      .query("adminFavourites")
      .withIndex("by_workspace_user", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("userId", userId),
      )
      .collect();

    if (rows.length === 0) {
      return DEFAULT_KEYS.map((key, idx) => {
        const mod = MODULE_MAP.get(key as any)!;
        return { ...mod, order: idx, isDefault: true };
      });
    }

    return rows
      .sort((a, b) => a.order - b.order)
      .map((r) => {
        const mod = MODULE_MAP.get(r.moduleKey as any);
        return mod ? { ...mod, order: r.order, isDefault: false } : null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  },
});

export const addFavourite = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    moduleKey: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    if (!MODULE_MAP.has(args.moduleKey as any)) {
      throw new ConvexError("Invalid admin module");
    }

    const existing = await ctx.db
      .query("adminFavourites")
      .withIndex("by_workspace_user", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("userId", userId),
      )
      .collect();

    if (existing.length === 0) {
      // Seed defaults first so adding a new favourite preserves defaults
      const now = Date.now();
      for (let i = 0; i < DEFAULT_KEYS.length; i++) {
        await ctx.db.insert("adminFavourites", {
          workspaceId: args.workspaceId,
          userId,
          moduleKey: DEFAULT_KEYS[i]!,
          order: i,
          createdAt: now,
        });
      }
      if (DEFAULT_KEYS.includes(args.moduleKey)) {
        return { success: true, alreadyExists: true };
      }
      await ctx.db.insert("adminFavourites", {
        workspaceId: args.workspaceId,
        userId,
        moduleKey: args.moduleKey,
        order: DEFAULT_KEYS.length,
        createdAt: now,
      });
      return { success: true };
    }

    if (existing.some((r) => r.moduleKey === args.moduleKey)) {
      return { success: true, alreadyExists: true };
    }

    const maxOrder = existing.reduce((m, r) => Math.max(m, r.order), -1);
    await ctx.db.insert("adminFavourites", {
      workspaceId: args.workspaceId,
      userId,
      moduleKey: args.moduleKey,
      order: maxOrder + 1,
      createdAt: Date.now(),
    });
    return { success: true };
  },
});

export const removeFavourite = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    moduleKey: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const existing = await ctx.db
      .query("adminFavourites")
      .withIndex("by_workspace_user", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("userId", userId),
      )
      .collect();

    const target = existing.find((r) => r.moduleKey === args.moduleKey);
    if (target) {
      await ctx.db.delete(target._id);
    }
    return { success: true };
  },
});

export const reorderFavourites = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    orderedKeys: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const existing = await ctx.db
      .query("adminFavourites")
      .withIndex("by_workspace_user", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("userId", userId),
      )
      .collect();

    const byKey = new Map(existing.map((r) => [r.moduleKey, r]));
    for (let i = 0; i < args.orderedKeys.length; i++) {
      const row = byKey.get(args.orderedKeys[i]!);
      if (row) {
        await ctx.db.patch(row._id, { order: i });
      }
    }
    return { success: true };
  },
});
