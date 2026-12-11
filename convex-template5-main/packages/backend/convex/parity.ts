// Generic per-workspace storage for greytHR-parity admin screens:
// - config: one JSON value per key (option forms, mappings, orderings)
// - records: lists of rows per kind (tables with Add/Edit/Delete), optionally per employee
import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { resolveAuthorizedWorkspace } from "./orgs";

async function adminWs(
  ctx: QueryCtx | MutationCtx,
  workspaceId?: Id<"workspaces">,
) {
  const userId = await getAuthUserId(ctx);
  if (!userId) throw new ConvexError("Unauthorized");
  const { workspace } = await resolveAuthorizedWorkspace(
    ctx,
    userId,
    workspaceId,
    ["admin"],
  );
  return { wsId: workspace._id, userId };
}

export const getConfig = query({
  args: { workspaceId: v.optional(v.id("workspaces")), key: v.string() },
  handler: async (ctx, { workspaceId, key }) => {
    const { wsId } = await adminWs(ctx, workspaceId);
    const row = await ctx.db
      .query("parityConfig")
      .withIndex("by_ws_key", (q) => q.eq("workspaceId", wsId).eq("key", key))
      .unique();
    return row?.value ?? null;
  },
});

export const setConfig = mutation({
  args: {
    workspaceId: v.optional(v.id("workspaces")),
    key: v.string(),
    value: v.any(),
  },
  handler: async (ctx, { workspaceId, key, value }) => {
    const { wsId, userId } = await adminWs(ctx, workspaceId);
    const row = await ctx.db
      .query("parityConfig")
      .withIndex("by_ws_key", (q) => q.eq("workspaceId", wsId).eq("key", key))
      .unique();
    const patch = { value, updatedAt: Date.now(), updatedBy: userId };
    if (row) await ctx.db.patch(row._id, patch);
    else await ctx.db.insert("parityConfig", { workspaceId: wsId, key, ...patch });
  },
});

export const listRecords = query({
  args: {
    workspaceId: v.optional(v.id("workspaces")),
    kind: v.string(),
    employeeId: v.optional(v.id("employees")),
  },
  handler: async (ctx, { workspaceId, kind, employeeId }) => {
    const { wsId } = await adminWs(ctx, workspaceId);
    const rows = await ctx.db
      .query("parityRecords")
      .withIndex("by_ws_kind", (q) => q.eq("workspaceId", wsId).eq("kind", kind))
      .collect();
    return employeeId ? rows.filter((r) => r.employeeId === employeeId) : rows;
  },
});

export const saveRecord = mutation({
  args: {
    workspaceId: v.optional(v.id("workspaces")),
    id: v.optional(v.id("parityRecords")),
    kind: v.string(),
    employeeId: v.optional(v.id("employees")),
    data: v.any(),
  },
  handler: async (ctx, { workspaceId, id, kind, employeeId, data }) => {
    const { wsId, userId } = await adminWs(ctx, workspaceId);
    if (id) {
      const row = await ctx.db.get(id);
      if (!row || row.workspaceId !== wsId) throw new ConvexError("Not found");
      await ctx.db.patch(id, { data, updatedAt: Date.now(), updatedBy: userId });
      return id;
    }
    return await ctx.db.insert("parityRecords", {
      workspaceId: wsId,
      kind,
      employeeId,
      data,
      updatedAt: Date.now(),
      updatedBy: userId,
    });
  },
});

export const deleteRecord = mutation({
  args: {
    workspaceId: v.optional(v.id("workspaces")),
    id: v.id("parityRecords"),
  },
  handler: async (ctx, { workspaceId, id }) => {
    const { wsId } = await adminWs(ctx, workspaceId);
    const row = await ctx.db.get(id);
    if (!row || row.workspaceId !== wsId) throw new ConvexError("Not found");
    await ctx.db.delete(id);
  },
});
