import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { audit } from "./auditLog";
import { requireRole } from "./orgs";
import { requireActiveSession } from "./sessions";

export const listPayItemGroups = query({
  args: { workspaceId: v.id("workspaces") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    return await ctx.db
      .query("payrollPayItemGroups")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
  },
});

export const savePayItemGroup = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    groupId: v.optional(v.id("payrollPayItemGroups")),
    groupName: v.string(),
    description: v.optional(v.string()),
    items: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    if (!args.groupName.trim()) throw new ConvexError("Group Name is required");

    const now = Date.now();
    if (args.groupId) {
      const existing = await ctx.db.get(args.groupId);
      if (!existing || existing.workspaceId !== args.workspaceId) {
        throw new ConvexError("Pay Item Group not found");
      }
      await ctx.db.patch(args.groupId, {
        groupName: args.groupName.trim(),
        description: args.description,
        items: args.items,
        updatedBy: userId,
        updatedAt: now,
      });
      await audit(ctx, args.workspaceId, userId, "payroll.payitem_group.update", {
        groupId: args.groupId,
      });
      return args.groupId;
    }

    const id = await ctx.db.insert("payrollPayItemGroups", {
      workspaceId: args.workspaceId,
      groupName: args.groupName.trim(),
      description: args.description,
      items: args.items,
      isSystemDefault: false,
      updatedBy: userId,
      updatedAt: now,
    });
    await audit(ctx, args.workspaceId, userId, "payroll.payitem_group.create", {
      groupId: id,
    });
    return id;
  },
});

export const deletePayItemGroup = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    groupId: v.id("payrollPayItemGroups"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    const existing = await ctx.db.get(args.groupId);
    if (!existing || existing.workspaceId !== args.workspaceId) {
      throw new ConvexError("Pay Item Group not found");
    }
    await ctx.db.delete(args.groupId);
    return { success: true };
  },
});

export const listRepositoryComponents = query({
  args: { workspaceId: v.id("workspaces") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    const rows = await ctx.db
      .query("payrollRepositoryComponents")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    return rows.sort((a, b) => a.sortOrder - b.sortOrder);
  },
});

export const saveRepositoryComponent = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    componentId: v.optional(v.id("payrollRepositoryComponents")),
    code: v.string(),
    name: v.string(),
    description: v.optional(v.string()),
    salaryType: v.union(
      v.literal("Income"),
      v.literal("Deduction"),
      v.literal("Others"),
    ),
    parentGroup: v.string(),
    sortOrder: v.number(),
    isTaxable: v.boolean(),
    isPfApplicable: v.boolean(),
    isEsiApplicable: v.boolean(),
    showInPayslip: v.boolean(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    if (!args.name.trim()) throw new ConvexError("Component Name is required");

    const now = Date.now();
    if (args.componentId) {
      const existing = await ctx.db.get(args.componentId);
      if (!existing || existing.workspaceId !== args.workspaceId) {
        throw new ConvexError("Component not found");
      }
      await ctx.db.patch(args.componentId, {
        code: args.code.trim(),
        name: args.name.trim(),
        description: args.description,
        salaryType: args.salaryType,
        parentGroup: args.parentGroup,
        sortOrder: args.sortOrder,
        isTaxable: args.isTaxable,
        isPfApplicable: args.isPfApplicable,
        isEsiApplicable: args.isEsiApplicable,
        showInPayslip: args.showInPayslip,
        updatedBy: userId,
        updatedAt: now,
      });
      await audit(ctx, args.workspaceId, userId, "payroll.repository.update", {
        componentId: args.componentId,
      });
      return args.componentId;
    }

    const id = await ctx.db.insert("payrollRepositoryComponents", {
      workspaceId: args.workspaceId,
      code: args.code.trim(),
      name: args.name.trim(),
      description: args.description,
      salaryType: args.salaryType,
      parentGroup: args.parentGroup,
      sortOrder: args.sortOrder,
      isTaxable: args.isTaxable,
      isPfApplicable: args.isPfApplicable,
      isEsiApplicable: args.isEsiApplicable,
      showInPayslip: args.showInPayslip,
      updatedBy: userId,
      updatedAt: now,
    });
    await audit(ctx, args.workspaceId, userId, "payroll.repository.create", {
      componentId: id,
    });
    return id;
  },
});

export const deleteRepositoryComponent = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    componentId: v.id("payrollRepositoryComponents"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    const existing = await ctx.db.get(args.componentId);
    if (!existing || existing.workspaceId !== args.workspaceId) {
      throw new ConvexError("Component not found");
    }
    await ctx.db.delete(args.componentId);
    return { success: true };
  },
});

export const updateSortOrder = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    orderedIds: v.array(v.id("payrollRepositoryComponents")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    const now = Date.now();
    for (let i = 0; i < args.orderedIds.length; i++) {
      const id = args.orderedIds[i]!;
      const existing = await ctx.db.get(id);
      if (existing && existing.workspaceId === args.workspaceId) {
        await ctx.db.patch(id, { sortOrder: i + 1, updatedBy: userId, updatedAt: now });
      }
    }
    await audit(ctx, args.workspaceId, userId, "payroll.sort_order.update", {
      count: args.orderedIds.length,
    });
    return { success: true };
  },
});

export const getPayslipGallerySetting = query({
  args: { workspaceId: v.id("workspaces") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    return await ctx.db
      .query("payrollPayslipSettings")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .first();
  },
});

export const selectPayslipTemplate = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    selectedTemplateId: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    const now = Date.now();
    const existing = await ctx.db
      .query("payrollPayslipSettings")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .first();
    if (existing) {
      await ctx.db.patch(existing._id, {
        selectedTemplateId: args.selectedTemplateId,
        updatedBy: userId,
        updatedAt: now,
      });
    } else {
      await ctx.db.insert("payrollPayslipSettings", {
        workspaceId: args.workspaceId,
        selectedTemplateId: args.selectedTemplateId,
        updatedBy: userId,
        updatedAt: now,
      });
    }
    await audit(ctx, args.workspaceId, userId, "payroll.payslip_template.select", {
      selectedTemplateId: args.selectedTemplateId,
    });
    return { success: true };
  },
});
