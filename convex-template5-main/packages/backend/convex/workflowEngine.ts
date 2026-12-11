import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { audit } from "./auditLog";
import { requireMember, requireRole } from "./orgs";

const MODULE_VALIDATOR = v.union(
  v.literal("leave"),
  v.literal("leave_comp_off"),
  v.literal("leave_cancel"),
  v.literal("help_desk"),
  v.literal("rh_leave"),
  v.literal("onboarding"),
  v.literal("resignation"),
  v.literal("confirmation"),
);

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

async function resolveActiveDelegate(
  ctx: QueryCtx | MutationCtx,
  workspaceId: Id<"workspaces">,
  reviewerEmployeeId: Id<"employees">,
  workflowModule: string,
): Promise<{ employeeId: Id<"employees">; name: string } | null> {
  const today = todayIsoDate();
  const delegates = await ctx.db
    .query("workflowDelegates")
    .withIndex("by_employee", (q) => q.eq("employeeId", reviewerEmployeeId))
    .collect();

  const match = delegates.find(
    (d) =>
      d.workspaceId === workspaceId &&
      d.status === "active" &&
      d.startDate <= today &&
      d.endDate >= today &&
      (d.workflowType === "all" ||
        d.workflowType.toLowerCase() === "all" ||
        d.workflowType.toLowerCase() === workflowModule.toLowerCase()),
  );

  if (!match) return null;
  const delegateEmp = await ctx.db.get(match.delegateEmployeeId);
  if (!delegateEmp || delegateEmp.workspaceId !== workspaceId) return null;
  return {
    employeeId: delegateEmp._id,
    name: `${delegateEmp.firstName} ${delegateEmp.lastName} (Delegated)`,
  };
}

async function resolveReviewerForLevel(
  ctx: QueryCtx | MutationCtx,
  workspaceId: Id<"workspaces">,
  employee: {
    _id: Id<"employees">;
    firstName: string;
    lastName: string;
    reportingManagerId?: Id<"employees">;
  },
  reviewerTypeId: string,
  reviewerTypeTitle: string,
  workflowModule: string,
): Promise<{ employeeId?: Id<"employees">; name: string }> {
  const reviewerTypes = await ctx.db
    .query("workflowReviewerTypes")
    .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
    .collect();

  const rt = reviewerTypes.find(
    (r) =>
      r.status === "active" &&
      (r._id === reviewerTypeId ||
        r.typeCode === reviewerTypeId ||
        r.typeName === reviewerTypeTitle),
  );

  const assignmentType = rt?.assignmentType ?? reviewerTypeTitle;
  let targetEmpId: Id<"employees"> | undefined;
  let targetName = reviewerTypeTitle || "Admin";

  if (assignmentType === "Self" || assignmentType === "Employee") {
    targetEmpId = employee._id;
    targetName = `${employee.firstName} ${employee.lastName}`;
  } else if (assignmentType === "Manager") {
    if (employee.reportingManagerId) {
      const mgr = await ctx.db.get(employee.reportingManagerId);
      if (mgr && mgr.workspaceId === workspaceId) {
        targetEmpId = mgr._id;
        targetName = `${mgr.firstName} ${mgr.lastName}`;
      }
    }
  } else if (assignmentType === "Manager's Manager") {
    if (employee.reportingManagerId) {
      const mgr = await ctx.db.get(employee.reportingManagerId);
      if (mgr?.reportingManagerId) {
        const mgr2 = await ctx.db.get(mgr.reportingManagerId);
        if (mgr2 && mgr2.workspaceId === workspaceId) {
          targetEmpId = mgr2._id;
          targetName = `${mgr2.firstName} ${mgr2.lastName}`;
        }
      }
    }
  } else if (assignmentType === "Named User" && rt?.namedUserId) {
    const named = await ctx.db.get(rt.namedUserId);
    if (named && named.workspaceId === workspaceId) {
      targetEmpId = named._id;
      targetName = `${named.firstName} ${named.lastName}`;
    }
  }

  if (targetEmpId) {
    const delegated = await resolveActiveDelegate(
      ctx,
      workspaceId,
      targetEmpId,
      workflowModule,
    );
    if (delegated) {
      return delegated;
    }
  }

  return { employeeId: targetEmpId, name: targetName };
}

// ═════════════════════════════════════════════════════════════════════════════
// 1. WORKFLOW DELEGATES
// ═════════════════════════════════════════════════════════════════════════════

export const listWorkflowDelegates = query({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.optional(v.id("employees")),
    workflowType: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireMember(ctx, userId, args.workspaceId);

    const delegates = await ctx.db
      .query("workflowDelegates")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .order("desc")
      .collect();

    const employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const empMap = new Map(employees.map((e) => [e._id, e]));

    return delegates
      .filter((d) => {
        if (args.employeeId && d.employeeId !== args.employeeId) return false;
        if (
          args.workflowType &&
          args.workflowType !== "Any" &&
          d.workflowType !== args.workflowType
        ) {
          return false;
        }
        return true;
      })
      .map((d) => {
        const emp = empMap.get(d.employeeId);
        const del = empMap.get(d.delegateEmployeeId);
        return {
          ...d,
          employeeName: emp ? `${emp.firstName} ${emp.lastName}` : "Unknown",
          employeeCode: emp?.employeeIdNumber ?? "",
          delegateName: del ? `${del.firstName} ${del.lastName}` : "Unknown",
          delegateCode: del?.employeeIdNumber ?? "",
        };
      });
  },
});

export const saveWorkflowDelegate = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    delegateId: v.optional(v.id("workflowDelegates")),
    employeeId: v.id("employees"),
    delegateEmployeeId: v.id("employees"),
    workflowType: v.string(),
    startDate: v.string(),
    endDate: v.string(),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    if (!args.startDate) throw new ConvexError("Please specify the From Date");
    if (!args.endDate) throw new ConvexError("Please specify the To Date");
    if (args.startDate > args.endDate) {
      throw new ConvexError("From Date cannot be after To Date");
    }
    if (args.employeeId === args.delegateEmployeeId) {
      throw new ConvexError("User and Delegatee cannot be the same employee");
    }

    const emp = await ctx.db.get(args.employeeId);
    const del = await ctx.db.get(args.delegateEmployeeId);
    if (!emp || emp.workspaceId !== args.workspaceId) {
      throw new ConvexError("Employee not found in workspace");
    }
    if (!del || del.workspaceId !== args.workspaceId) {
      throw new ConvexError("Delegatee not found in workspace");
    }

    const now = Date.now();
    if (args.delegateId) {
      const existing = await ctx.db.get(args.delegateId);
      if (!existing || existing.workspaceId !== args.workspaceId) {
        throw new ConvexError("Delegate record not found");
      }
      await ctx.db.patch(args.delegateId, {
        employeeId: args.employeeId,
        delegateEmployeeId: args.delegateEmployeeId,
        workflowType: args.workflowType,
        startDate: args.startDate,
        endDate: args.endDate,
        notes: args.notes,
        updatedAt: now,
      });
      await audit(ctx, args.workspaceId, userId, "workflow.delegate.update", {
        delegateId: args.delegateId,
      });
      return args.delegateId;
    }

    const id = await ctx.db.insert("workflowDelegates", {
      workspaceId: args.workspaceId,
      employeeId: args.employeeId,
      delegateEmployeeId: args.delegateEmployeeId,
      workflowType: args.workflowType,
      startDate: args.startDate,
      endDate: args.endDate,
      status: "active",
      notes: args.notes,
      createdAt: now,
      updatedAt: now,
    });

    await audit(ctx, args.workspaceId, userId, "workflow.delegate.create", {
      delegateId: id,
    });
    return id;
  },
});

export const deleteWorkflowDelegate = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    delegateId: v.id("workflowDelegates"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const existing = await ctx.db.get(args.delegateId);
    if (!existing || existing.workspaceId !== args.workspaceId) {
      throw new ConvexError("Delegate record not found");
    }
    await ctx.db.delete(args.delegateId);
    await audit(ctx, args.workspaceId, userId, "workflow.delegate.delete", {
      delegateId: args.delegateId,
    });
    return { success: true };
  },
});

// ═════════════════════════════════════════════════════════════════════════════
// 2. WORKFLOW REVIEWERS TYPES
// ═════════════════════════════════════════════════════════════════════════════

export const listReviewerTypes = query({
  args: {
    workspaceId: v.id("workspaces"),
    search: v.optional(v.string()),
    assignmentType: v.optional(v.string()),
    status: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireMember(ctx, userId, args.workspaceId);

    const rows = await ctx.db
      .query("workflowReviewerTypes")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .order("desc")
      .collect();

    return rows.filter((r) => {
      if (args.status && args.status !== "ALL" && r.status !== args.status.toLowerCase()) {
        return false;
      }
      if (
        args.assignmentType &&
        args.assignmentType !== "ALL" &&
        (r.assignmentType ?? r.typeName).trim().toLowerCase() !==
          args.assignmentType.trim().toLowerCase()
      ) {
        return false;
      }
      if (args.search?.trim()) {
        const q = args.search.trim().toLowerCase();
        return (
          r.typeName.toLowerCase().includes(q) ||
          (r.assignmentType ?? "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  },
});

export const saveReviewerType = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    reviewerTypeId: v.optional(v.id("workflowReviewerTypes")),
    title: v.string(),
    assignmentType: v.string(),
    namedUserId: v.optional(v.id("employees")),
    description: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    if (!args.title.trim()) throw new ConvexError("Please enter title");
    if (!args.assignmentType.trim()) {
      throw new ConvexError("Please select Assignment Type");
    }

    let namedUserName: string | undefined;
    if (args.assignmentType === "Named User") {
      if (!args.namedUserId) throw new ConvexError("Please select a user");
      const emp = await ctx.db.get(args.namedUserId);
      if (!emp || emp.workspaceId !== args.workspaceId) {
        throw new ConvexError("Selected user not found in workspace");
      }
      namedUserName = `${emp.firstName} ${emp.lastName}`;
    }

    const now = Date.now();
    const typeCode = args.title
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "_");

    if (args.reviewerTypeId) {
      const existing = await ctx.db.get(args.reviewerTypeId);
      if (!existing || existing.workspaceId !== args.workspaceId) {
        throw new ConvexError("Reviewer type not found");
      }
      await ctx.db.patch(args.reviewerTypeId, {
        typeName: args.title.trim(),
        assignmentType: args.assignmentType,
        namedUserId: args.namedUserId,
        namedUserName,
        description: args.description ?? existing.description,
        updatedAt: now,
      });
      await audit(ctx, args.workspaceId, userId, "workflow.reviewer_type.update", {
        reviewerTypeId: args.reviewerTypeId,
      });
      return args.reviewerTypeId;
    }

    const id = await ctx.db.insert("workflowReviewerTypes", {
      workspaceId: args.workspaceId,
      typeCode,
      typeName: args.title.trim(),
      assignmentType: args.assignmentType,
      namedUserId: args.namedUserId,
      namedUserName,
      description: args.description ?? `${args.assignmentType} reviewer`,
      hierarchyLevel: 1,
      isSystemDefault: false,
      status: "active",
      createdAt: now,
      updatedAt: now,
    });

    await audit(ctx, args.workspaceId, userId, "workflow.reviewer_type.create", {
      reviewerTypeId: id,
    });
    return id;
  },
});

export const toggleReviewerTypeStatus = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    reviewerTypeId: v.id("workflowReviewerTypes"),
    status: v.union(v.literal("active"), v.literal("inactive")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const existing = await ctx.db.get(args.reviewerTypeId);
    if (!existing || existing.workspaceId !== args.workspaceId) {
      throw new ConvexError("Reviewer type not found");
    }

    await ctx.db.patch(args.reviewerTypeId, {
      status: args.status,
      updatedAt: Date.now(),
    });
    await audit(ctx, args.workspaceId, userId, "workflow.reviewer_type.status", {
      reviewerTypeId: args.reviewerTypeId,
      status: args.status,
    });
    return { success: true };
  },
});

export const deleteReviewerType = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    reviewerTypeId: v.id("workflowReviewerTypes"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const existing = await ctx.db.get(args.reviewerTypeId);
    if (!existing || existing.workspaceId !== args.workspaceId) {
      throw new ConvexError("Reviewer type not found");
    }
    await ctx.db.delete(args.reviewerTypeId);
    return { success: true };
  },
});

// ═════════════════════════════════════════════════════════════════════════════
// 3. WORKFLOW POLICIES (WORKFLOW LEVELS WIZARD)
// ═════════════════════════════════════════════════════════════════════════════

export const listWorkflowPolicies = query({
  args: {
    workspaceId: v.id("workspaces"),
    tab: v.optional(v.union(v.literal("active"), v.literal("closed"))),
    workflowType: v.optional(v.string()),
    search: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireMember(ctx, userId, args.workspaceId);

    const policies = await ctx.db
      .query("workflowPolicies")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .order("desc")
      .collect();

    return policies.filter((p) => {
      if (args.tab === "closed") {
        if (p.status !== "closed") return false;
      } else if (args.tab === "active") {
        if (p.status === "closed") return false;
      }
      if (
        args.workflowType &&
        args.workflowType !== "All" &&
        p.workflowType !== args.workflowType
      ) {
        return false;
      }
      if (args.search?.trim()) {
        const q = args.search.trim().toLowerCase();
        return (
          p.policyName.toLowerCase().includes(q) ||
          p.workflowType.toLowerCase().includes(q)
        );
      }
      return true;
    });
  },
});

export const saveWorkflowPolicy = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    policyId: v.optional(v.id("workflowPolicies")),
    workflowType: v.string(),
    policyName: v.string(),
    policyDescription: v.optional(v.string()),
    requestType: v.optional(v.string()),
    employeeFilter: v.string(),
    leaveScheme: v.optional(v.string()),
    initiator: v.string(),
    totalLevels: v.number(),
    levelsConfig: v.array(
      v.object({
        levelIndex: v.number(),
        reviewerTypeId: v.string(),
        reviewerTypeTitle: v.string(),
        actions: v.array(v.string()),
        autoForwardDueDays: v.optional(v.number()),
        tasksCount: v.optional(v.number()),
      }),
    ),
    escalationDays: v.optional(v.number()),
    escalationEmployeeId: v.optional(v.id("employees")),
    canReopen: v.optional(v.boolean()),
    autoClose: v.optional(v.boolean()),
    autoCloseDays: v.optional(v.number()),
    status: v.optional(v.union(v.literal("draft"), v.literal("active"))),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    if (!args.policyName.trim()) {
      throw new ConvexError("Policy Name is required");
    }
    if (args.totalLevels < 1 || args.totalLevels > 5) {
      throw new ConvexError("Reviewer Levels must be between 1 and 5");
    }

    const now = Date.now();
    if (args.policyId) {
      const existing = await ctx.db.get(args.policyId);
      if (!existing || existing.workspaceId !== args.workspaceId) {
        throw new ConvexError("Workflow policy not found");
      }
      await ctx.db.patch(args.policyId, {
        workflowType: args.workflowType,
        policyName: args.policyName.trim(),
        policyDescription: args.policyDescription,
        requestType: args.requestType,
        employeeFilter: args.employeeFilter,
        leaveScheme: args.leaveScheme,
        initiator: args.initiator,
        totalLevels: args.totalLevels,
        levelsConfig: args.levelsConfig,
        escalationDays: args.escalationDays,
        escalationEmployeeId: args.escalationEmployeeId,
        canReopen: args.canReopen,
        autoClose: args.autoClose,
        autoCloseDays: args.autoCloseDays,
        status: args.status ?? existing.status,
        updatedAt: now,
      });
      await audit(ctx, args.workspaceId, userId, "workflow.policy.update", {
        policyId: args.policyId,
      });
      return args.policyId;
    }

    const id = await ctx.db.insert("workflowPolicies", {
      workspaceId: args.workspaceId,
      workflowType: args.workflowType,
      policyName: args.policyName.trim(),
      policyDescription: args.policyDescription,
      requestType: args.requestType,
      employeeFilter: args.employeeFilter,
      leaveScheme: args.leaveScheme,
      initiator: args.initiator,
      totalLevels: args.totalLevels,
      levelsConfig: args.levelsConfig,
      escalationDays: args.escalationDays,
      escalationEmployeeId: args.escalationEmployeeId,
      canReopen: args.canReopen,
      autoClose: args.autoClose,
      autoCloseDays: args.autoCloseDays,
      status: args.status ?? "draft",
      createdBy: userId,
      createdAt: now,
      updatedAt: now,
    });
    await audit(ctx, args.workspaceId, userId, "workflow.policy.create", {
      policyId: id,
    });
    return id;
  },
});

export const updateWorkflowPolicyStatus = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    policyId: v.id("workflowPolicies"),
    status: v.union(v.literal("draft"), v.literal("active"), v.literal("closed")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const existing = await ctx.db.get(args.policyId);
    if (!existing || existing.workspaceId !== args.workspaceId) {
      throw new ConvexError("Workflow policy not found");
    }

    await ctx.db.patch(args.policyId, {
      status: args.status,
      updatedAt: Date.now(),
    });
    await audit(ctx, args.workspaceId, userId, "workflow.policy.status", {
      policyId: args.policyId,
      status: args.status,
    });
    return { success: true };
  },
});

export const deleteWorkflowPolicy = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    policyId: v.id("workflowPolicies"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const existing = await ctx.db.get(args.policyId);
    if (!existing || existing.workspaceId !== args.workspaceId) {
      throw new ConvexError("Workflow policy not found");
    }
    await ctx.db.delete(args.policyId);
    await audit(ctx, args.workspaceId, userId, "workflow.policy.delete", {
      policyId: args.policyId,
    });
    return { success: true };
  },
});

// ═════════════════════════════════════════════════════════════════════════════
// 4. UNIFIED WORKFLOW ENGINE (REQUESTS, ROUTING, APPROVALS, HISTORY)
// ═════════════════════════════════════════════════════════════════════════════

export const submitWorkflowRequest = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
    module: MODULE_VALIDATOR,
    title: v.string(),
    reason: v.optional(v.string()),
    metadata: v.any(),
    policyId: v.optional(v.id("workflowPolicies")),
    ccEmails: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireMember(ctx, userId, args.workspaceId);

    const emp = await ctx.db.get(args.employeeId);
    if (!emp || emp.workspaceId !== args.workspaceId) {
      throw new ConvexError("Employee not found in workspace");
    }

    // Find active policy if not explicitly provided
    let policy = args.policyId ? await ctx.db.get(args.policyId) : null;
    if (policy && (policy.workspaceId !== args.workspaceId || policy.status !== "active")) {
      throw new ConvexError("Selected workflow policy is not active");
    }
    if (!policy) {
      const policies = await ctx.db
        .query("workflowPolicies")
        .withIndex("by_workspace_status", (q) =>
          q.eq("workspaceId", args.workspaceId).eq("status", "active"),
        )
        .collect();
      policy =
        policies.find(
          (p) => p.workflowType.toLowerCase() === args.module.replace(/_/g, " ").toLowerCase(),
        ) ?? null;
    }

    const totalLevels = policy ? policy.totalLevels : 1;
    const level1Config = policy?.levelsConfig.find((l) => l.levelIndex === 1);
    const resolved = await resolveReviewerForLevel(
      ctx,
      args.workspaceId,
      emp,
      level1Config?.reviewerTypeId ?? "MANAGER",
      level1Config?.reviewerTypeTitle ?? "Manager",
      args.module,
    );

    const now = Date.now();
    const requestNumber = `WF-${new Date(now).getFullYear()}-${String(now).slice(-5)}`;

    const requestId = await ctx.db.insert("workflowRequests", {
      workspaceId: args.workspaceId,
      employeeId: args.employeeId,
      policyId: policy?._id,
      module: args.module,
      requestNumber,
      title: args.title,
      reason: args.reason,
      metadata: args.metadata ?? {},
      currentLevel: 1,
      totalLevels,
      currentReviewerEmployeeId: resolved.employeeId,
      currentReviewerName: resolved.name,
      status: "pending",
      submittedByUserId: userId,
      submittedAt: now,
      ccEmails: args.ccEmails,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("workflowHistory", {
      workspaceId: args.workspaceId,
      requestId,
      step: `Submit ${args.title}`,
      ownerName: `${emp.firstName} ${emp.lastName}`,
      actorUserId: userId,
      actorEmployeeId: emp._id,
      status: "Applied",
      remarks: args.reason,
      levelIndex: 0,
      timestamp: now,
    });

    await audit(ctx, args.workspaceId, userId, "workflow.request.submit", {
      requestId,
      module: args.module,
      employeeId: args.employeeId,
    });

    return requestId;
  },
});

export const listWorkflowRequests = query({
  args: {
    workspaceId: v.id("workspaces"),
    module: MODULE_VALIDATOR,
    statusTab: v.union(v.literal("pending"), v.literal("completed")),
    employeeId: v.optional(v.id("employees")),
    search: v.optional(v.string()),
    fromDate: v.optional(v.string()),
    toDate: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireMember(ctx, userId, args.workspaceId);

    const rows = await ctx.db
      .query("workflowRequests")
      .withIndex("by_workspace_module", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("module", args.module),
      )
      .order("desc")
      .collect();

    const employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const empMap = new Map(employees.map((e) => [e._id, e]));

    return rows
      .filter((r) => {
        if (args.statusTab === "pending") {
          if (r.status !== "pending" && r.status !== "returned") return false;
        } else {
          if (r.status === "pending" || r.status === "returned") return false;
        }
        if (args.employeeId && r.employeeId !== args.employeeId) return false;
        if (args.fromDate) {
          const fromTs = new Date(`${args.fromDate}T00:00:00Z`).getTime();
          if (r.submittedAt < fromTs) return false;
        }
        if (args.toDate) {
          const toTs = new Date(`${args.toDate}T23:59:59Z`).getTime();
          if (r.submittedAt > toTs) return false;
        }
        if (args.search?.trim()) {
          const emp = empMap.get(r.employeeId);
          const empName = emp ? `${emp.firstName} ${emp.lastName}`.toLowerCase() : "";
          const empCode = (emp?.employeeIdNumber ?? "").toLowerCase();
          const q = args.search.trim().toLowerCase();
          return (
            empName.includes(q) ||
            empCode.includes(q) ||
            r.requestNumber.toLowerCase().includes(q) ||
            r.title.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .map((r) => {
        const emp = empMap.get(r.employeeId);
        return {
          ...r,
          employeeName: emp ? `${emp.firstName} ${emp.lastName}` : "Unknown",
          employeeCode: emp?.employeeIdNumber ?? "",
          department: emp?.department ?? "General",
          designation: emp?.designation ?? "Associate",
        };
      });
  },
});

export const getWorkflowRequestDetails = query({
  args: {
    workspaceId: v.id("workspaces"),
    requestId: v.id("workflowRequests"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireMember(ctx, userId, args.workspaceId);

    const req = await ctx.db.get(args.requestId);
    if (!req || req.workspaceId !== args.workspaceId) {
      throw new ConvexError("Workflow request not found");
    }

    const employee = await ctx.db.get(req.employeeId);
    const history = await ctx.db
      .query("workflowHistory")
      .withIndex("by_request", (q) => q.eq("requestId", args.requestId))
      .collect();

    return {
      request: req,
      employee,
      history: history.sort((a, b) => a.timestamp - b.timestamp),
    };
  },
});

export const actOnWorkflowRequest = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    requestId: v.id("workflowRequests"),
    action: v.union(
      v.literal("approve"),
      v.literal("reject"),
      v.literal("withdraw"),
      v.literal("return"),
    ),
    remarks: v.optional(v.string()),
    ccEmails: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    const membership = await requireMember(ctx, userId, args.workspaceId);

    const req = await ctx.db.get(args.requestId);
    if (!req || req.workspaceId !== args.workspaceId) {
      throw new ConvexError("Workflow request not found");
    }

    if (req.status !== "pending" && req.status !== "returned") {
      throw new ConvexError(
        `Cannot ${args.action} a request that is already ${req.status}`,
      );
    }

    // Authorization check: admin/hr, assigned reviewer, active delegate, or submitter (for withdraw)
    const isAdminOrHr = membership.role === "admin";
    const actorEmployee = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .filter((q) => q.eq(q.field("userId"), userId))
      .first();

    let isAuthorized = isAdminOrHr;
    if (args.action === "withdraw" && req.submittedByUserId === userId) {
      isAuthorized = true;
    }
    if (
      actorEmployee &&
      req.currentReviewerEmployeeId &&
      actorEmployee._id === req.currentReviewerEmployeeId
    ) {
      isAuthorized = true;
    }
    if (actorEmployee && req.currentReviewerEmployeeId && !isAuthorized) {
      const delegated = await resolveActiveDelegate(
        ctx,
        args.workspaceId,
        req.currentReviewerEmployeeId,
        req.module,
      );
      if (delegated && delegated.employeeId === actorEmployee._id) {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      throw new ConvexError(
        "Unauthorized: You are not the assigned reviewer or an authorized delegate",
      );
    }

    const now = Date.now();
    const actorName = actorEmployee
      ? `${actorEmployee.firstName} ${actorEmployee.lastName}`
      : "Admin";

    if (args.action === "reject" || args.action === "withdraw" || args.action === "return") {
      const nextStatus =
        args.action === "reject"
          ? "rejected"
          : args.action === "withdraw"
            ? "withdrawn"
            : "returned";

      await ctx.db.patch(args.requestId, {
        status: nextStatus,
        completedAt: args.action === "return" ? undefined : now,
        ccEmails: args.ccEmails ?? req.ccEmails,
        updatedAt: now,
      });

      await ctx.db.insert("workflowHistory", {
        workspaceId: args.workspaceId,
        requestId: args.requestId,
        step: `Level ${req.currentLevel} ${args.action === "reject" ? "Reject" : args.action === "withdraw" ? "Withdraw" : "Return"}`,
        ownerName: actorName,
        actorUserId: userId,
        actorEmployeeId: actorEmployee?._id,
        status:
          args.action === "reject"
            ? "Rejected"
            : args.action === "withdraw"
              ? "Withdrawn"
              : "Returned",
        remarks: args.remarks,
        levelIndex: req.currentLevel,
        timestamp: now,
      });

      await audit(ctx, args.workspaceId, userId, `workflow.request.${args.action}`, {
        requestId: args.requestId,
      });
      return { status: nextStatus, currentLevel: req.currentLevel };
    }

    // Approve action: advance sequential level or complete
    if (req.currentLevel < req.totalLevels) {
      const nextLevel = req.currentLevel + 1;
      const policy = req.policyId ? await ctx.db.get(req.policyId) : null;
      const emp = await ctx.db.get(req.employeeId);
      const nextConfig = policy?.levelsConfig.find((l) => l.levelIndex === nextLevel);
      const resolved = emp
        ? await resolveReviewerForLevel(
            ctx,
            args.workspaceId,
            emp,
            nextConfig?.reviewerTypeId ?? "HR_ADMIN",
            nextConfig?.reviewerTypeTitle ?? `Level ${nextLevel} Reviewer`,
            req.module,
          )
        : { employeeId: undefined, name: `Level ${nextLevel} Reviewer` };

      await ctx.db.patch(args.requestId, {
        currentLevel: nextLevel,
        currentReviewerEmployeeId: resolved.employeeId,
        currentReviewerName: resolved.name,
        ccEmails: args.ccEmails ?? req.ccEmails,
        updatedAt: now,
      });

      await ctx.db.insert("workflowHistory", {
        workspaceId: args.workspaceId,
        requestId: args.requestId,
        step: `Level ${req.currentLevel} Approval`,
        ownerName: actorName,
        actorUserId: userId,
        actorEmployeeId: actorEmployee?._id,
        status: "Approved & Forwarded",
        remarks: args.remarks,
        levelIndex: req.currentLevel,
        timestamp: now,
      });

      await audit(ctx, args.workspaceId, userId, "workflow.request.approve_forward", {
        requestId: args.requestId,
        nextLevel,
      });
      return { status: "pending", currentLevel: nextLevel };
    }

    // Final level approval -> completed
    await ctx.db.patch(args.requestId, {
      status: "completed",
      completedAt: now,
      ccEmails: args.ccEmails ?? req.ccEmails,
      updatedAt: now,
    });

    await ctx.db.insert("workflowHistory", {
      workspaceId: args.workspaceId,
      requestId: args.requestId,
      step: `Level ${req.currentLevel} Final Approval`,
      ownerName: actorName,
      actorUserId: userId,
      actorEmployeeId: actorEmployee?._id,
      status: "Completed",
      remarks: args.remarks,
      levelIndex: req.currentLevel,
      timestamp: now,
    });

    await audit(ctx, args.workspaceId, userId, "workflow.request.complete", {
      requestId: args.requestId,
    });
    return { status: "completed", currentLevel: req.currentLevel };
  },
});
