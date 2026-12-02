import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import { audit } from "./auditLog";
import {
  assertAnotherUsableAdminExists,
  requireMember,
  requireRole,
} from "./orgs";

// Default clearance checklist departments per enterprise HRMS standard
export const DEFAULT_CLEARANCE_CHECKLIST = [
  {
    departmentKey: "it_assets",
    departmentLabel: "IT & Hardware Asset Recovery",
    status: "pending" as const,
    responsibleOwner: "IT Operations",
  },
  {
    departmentKey: "finance_dues",
    departmentLabel: "Finance & Outstanding Advance/Loan Recovery",
    status: "pending" as const,
    responsibleOwner: "Finance & Accounts",
  },
  {
    departmentKey: "admin_access",
    departmentLabel: "Administration & Physical ID/Access Card",
    status: "pending" as const,
    responsibleOwner: "Administration & Facilities",
  },
  {
    departmentKey: "reporting_manager",
    departmentLabel: "Reporting Manager Handover & Knowledge Transfer",
    status: "pending" as const,
    responsibleOwner: "Reporting Manager",
  },
  {
    departmentKey: "hr_formalities",
    departmentLabel: "HR Exit Formalities & Survey",
    status: "pending" as const,
    responsibleOwner: "Human Resources",
  },
];

// Helper to resolve actor display name
async function getActorName(ctx: any, userId: Id<"users">): Promise<string> {
  const user = await ctx.db.get(userId);
  if (user?.name) return user.name;
  if (user?.email) return user.email;
  return "HR Administrator";
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. LIST OFFBOARDING KANBAN RECORDS
// ─────────────────────────────────────────────────────────────────────────────
export const listOffboardingKanban = query({
  args: {
    workspaceId: v.id("workspaces"),
    stage: v.optional(
      v.union(
        v.literal("pre_clearance"),
        v.literal("clearance"),
        v.literal("post_clearance"),
      ),
    ),
    department: v.optional(v.string()),
    search: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    let clearances = await ctx.db
      .query("offboardingClearances")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .order("desc")
      .collect();

    if (args.stage) {
      clearances = clearances.filter((c) => c.stage === args.stage);
    }

    // Enrich with employee data and F&F settlement link
    const employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const empMap = new Map(employees.map((e) => [e._id, e]));

    const settlements = await ctx.db
      .query("fnfSettlements")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const settlementMap = new Map(settlements.map((s) => [s.employeeId, s]));

    const hrUserIds = new Set<string>();
    for (const c of clearances) {
      if (c.assignedHrOwnerId) hrUserIds.add(c.assignedHrOwnerId);
    }
    const userMap = new Map<string, string>();
    await Promise.all(
      Array.from(hrUserIds).map(async (uid) => {
        const u = await ctx.db.get(uid as any);
        if (u) {
          userMap.set(u._id, (u as any).name || (u as any).email || "HR");
        }
      }),
    );

    const enriched = clearances.map((c) => {
      const emp = empMap.get(c.employeeId);
      const fnf = settlementMap.get(c.employeeId);

      const totalItems = c.departmentChecklist.length;
      const completedItems = c.departmentChecklist.filter(
        (i) => i.status === "completed",
      ).length;
      const blockedItems = c.departmentChecklist.filter(
        (i) => i.status === "blocked",
      ).length;

      return {
        ...c,
        employeeName: emp ? `${emp.firstName} ${emp.lastName}`.trim() : "Unknown",
        employeeIdNumber: emp?.employeeIdNumber ?? emp?._id.slice(-6).toUpperCase() ?? "EMP",
        department: emp?.department ?? "General",
        designation: emp?.designation ?? "Employee",
        employeeStatus: emp?.status ?? "active",
        assignedHrName: c.assignedHrOwnerId ? userMap.get(c.assignedHrOwnerId) : undefined,
        fnfSettlementId: fnf?._id,
        fnfClearanceStatus: fnf?.clearanceStatus,
        fnfGrossPayable: fnf?.grossPayable,
        fnfNetPayable: fnf?.netSettlementPayable,
        clearanceProgress: {
          total: totalItems,
          completed: completedItems,
          blocked: blockedItems,
          percent: totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0,
        },
      };
    });

    // Apply optional filters
    let results = enriched;
    if (args.department && args.department !== "ALL") {
      results = results.filter((r) => r.department === args.department);
    }
    if (args.search) {
      const q = args.search.trim().toLowerCase();
      results = results.filter(
        (r) =>
          r.employeeName.toLowerCase().includes(q) ||
          r.employeeIdNumber.toLowerCase().includes(q) ||
          r.department.toLowerCase().includes(q),
      );
    }

    return results;
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. GET SINGLE OFFBOARDING DETAILS
// ─────────────────────────────────────────────────────────────────────────────
export const getOffboardingDetails = query({
  args: {
    workspaceId: v.id("workspaces"),
    clearanceId: v.id("offboardingClearances"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const clearance = await ctx.db.get(args.clearanceId);
    if (!clearance || clearance.workspaceId !== args.workspaceId) {
      throw new ConvexError("Clearance record not found or access denied.");
    }

    const emp = await ctx.db.get(clearance.employeeId);
    const fnf = await ctx.db
      .query("fnfSettlements")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .filter((q) => q.eq(q.field("employeeId"), clearance.employeeId))
      .first();

    const resignation = clearance.resignationId
      ? await ctx.db.get(clearance.resignationId)
      : null;

    let assignedHrName: string | undefined = undefined;
    if (clearance.assignedHrOwnerId) {
      const u = await ctx.db.get(clearance.assignedHrOwnerId);
      if (u) {
        assignedHrName = (u as any).name || (u as any).email || "HR";
      }
    }

    return {
      ...clearance,
      employee: emp
        ? {
            _id: emp._id,
            firstName: emp.firstName,
            lastName: emp.lastName,
            email: emp.email,
            phone: emp.phone,
            employeeIdNumber: emp.employeeIdNumber,
            department: emp.department,
            designation: emp.designation,
            joiningDate: emp.joiningDate,
            status: emp.status,
            separationMode: emp.separationMode,
            leavingDate: emp.leavingDate,
            hasLeftOrganization: emp.hasLeftOrganization,
            fitForRehire: emp.fitForRehire,
            clearanceCompleted: emp.clearanceCompleted,
          }
        : null,
      resignation: resignation
        ? {
            _id: resignation._id,
            proposedResignationDate: resignation.proposedResignationDate,
            noticePeriodDays: resignation.noticePeriodDays,
            expectedLastWorkingDay: resignation.expectedLastWorkingDay,
            approvedLastWorkingDay: resignation.approvedLastWorkingDay,
            reason: resignation.reason,
            status: resignation.status,
          }
        : null,
      fnfSettlement: fnf
        ? {
            _id: fnf._id,
            clearanceStatus: fnf.clearanceStatus,
            grossPayable: fnf.grossPayable,
            totalDeductions: fnf.totalDeductions,
            netSettlementPayable: fnf.netSettlementPayable,
            isLocked: fnf.isLocked,
            leavingDate: fnf.leavingDate,
          }
        : null,
      assignedHrName,
    };
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. INITIATE OFFBOARDING FOR EMPLOYEE
// ─────────────────────────────────────────────────────────────────────────────
export const initiateOffboarding = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
    resignationId: v.optional(v.id("resignations")),
    separationMode: v.string(), // "resigned", "terminated", "absconding", "retired", "contract_end", "other"
    resignationDate: v.string(), // "YYYY-MM-DD"
    lastWorkingDay: v.string(), // "YYYY-MM-DD"
    noticePeriodDays: v.number(),
    noticeServed: v.boolean(),
    exitReason: v.optional(v.string()),
    remarks: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const employee = await ctx.db.get(args.employeeId);
    if (!employee || employee.workspaceId !== args.workspaceId) {
      throw new ConvexError("Invalid employee reference or cross-tenant violation.");
    }

    // Check if employee already has an active offboarding record
    const existing = await ctx.db
      .query("offboardingClearances")
      .withIndex("by_workspace_employee", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("employeeId", args.employeeId),
      )
      .first();

    if (existing) {
      throw new ConvexError(
        "An offboarding clearance record already exists for this employee.",
      );
    }

    // Validate date format
    if (!/^\d{4}-\d{2}-\d{2}$/.test(args.resignationDate) || !/^\d{4}-\d{2}-\d{2}$/.test(args.lastWorkingDay)) {
      throw new ConvexError("Invalid date format. Expected YYYY-MM-DD.");
    }

    const now = Date.now();
    const actorName = await getActorName(ctx, userId);

    const checklist = DEFAULT_CLEARANCE_CHECKLIST.map((item) => ({
      ...item,
      status: "pending" as const,
    }));

    const activityHistory = [
      {
        action: "exit_initiated",
        fromStage: undefined,
        toStage: "pre_clearance",
        actorUserId: userId,
        actorName,
        remarks: args.remarks?.trim() || "Offboarding clearance process initiated",
        timestamp: now,
      },
    ];

    const clearanceId = await ctx.db.insert("offboardingClearances", {
      workspaceId: args.workspaceId,
      employeeId: args.employeeId,
      resignationId: args.resignationId,
      stage: "pre_clearance",
      separationMode: args.separationMode,
      resignationDate: args.resignationDate,
      lastWorkingDay: args.lastWorkingDay,
      noticePeriodDays: args.noticePeriodDays,
      noticeServed: args.noticeServed,
      assignedHrOwnerId: userId,
      exitReason: args.exitReason?.trim(),
      remarks: args.remarks?.trim(),
      departmentChecklist: checklist,
      activityHistory,
      createdAt: now,
      updatedAt: now,
    });

    // Update employee master separation fields in sync
    await ctx.db.patch(args.employeeId, {
      separationMode: args.separationMode as any,
      resignationSubmittedDate: args.resignationDate,
      leavingDate: args.lastWorkingDay,
      leavingReason: args.exitReason?.trim() || employee.leavingReason,
      noticeServed: args.noticeServed,
      clearanceCompleted: false,
      updatedAt: now,
    });

    await audit(ctx, args.workspaceId, userId, "offboarding.initiated", {
      clearanceId,
      employeeId: args.employeeId,
      stage: "pre_clearance",
      lastWorkingDay: args.lastWorkingDay,
    });

    return clearanceId;
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. TRANSITION OFFBOARDING STAGE (Pre Clearance -> Clearance -> Post Clearance)
// ─────────────────────────────────────────────────────────────────────────────
export const transitionOffboardingStage = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    clearanceId: v.id("offboardingClearances"),
    targetStage: v.union(
      v.literal("pre_clearance"),
      v.literal("clearance"),
      v.literal("post_clearance"),
    ),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const clearance = await ctx.db.get(args.clearanceId);
    if (!clearance || clearance.workspaceId !== args.workspaceId) {
      throw new ConvexError("Clearance record not found or cross-tenant violation.");
    }

    if (!args.reason || !args.reason.trim()) {
      throw new ConvexError("Transition remarks/reason is mandatory.");
    }

    const currentStage = clearance.stage;
    const targetStage = args.targetStage;

    // Rule 1: No duplicate transitions
    if (currentStage === targetStage) {
      throw new ConvexError(`Clearance is already in stage '${targetStage}'.`);
    }

    // Rule 2: Strictly prevent stage skipping
    if (currentStage === "pre_clearance" && targetStage === "post_clearance") {
      throw new ConvexError(
        "Invalid transition: Cannot skip 'Clearance' stage. Pre-clearance must transition through Clearance first.",
      );
    }
    if (currentStage === "post_clearance" && targetStage === "pre_clearance") {
      throw new ConvexError(
        "Invalid transition: Post-clearance cannot be directly reverted to Pre-clearance.",
      );
    }

    // Rule 3: Clearance -> Post Clearance requires all checklist items to be COMPLETED (or non-blocked)
    if (targetStage === "post_clearance") {
      const blockedItems = clearance.departmentChecklist.filter((i) => i.status === "blocked");
      if (blockedItems.length > 0) {
        const labels = blockedItems.map((b) => b.departmentLabel).join(", ");
        throw new ConvexError(
          `Cannot move to Post Clearance. Blocked departmental items exist: ${labels}`,
        );
      }

      const pendingItems = clearance.departmentChecklist.filter((i) => i.status === "pending");
      if (pendingItems.length > 0) {
        const labels = pendingItems.map((p) => p.departmentLabel).join(", ");
        throw new ConvexError(
          `Cannot move to Post Clearance. Pending departmental clearances remain: ${labels}`,
        );
      }
    }

    const now = Date.now();
    const actorName = await getActorName(ctx, userId);

    const historyEntry = {
      action: "stage_transition",
      fromStage: currentStage,
      toStage: targetStage,
      actorUserId: userId,
      actorName,
      remarks: args.reason.trim(),
      timestamp: now,
    };

    const patchData: any = {
      stage: targetStage,
      activityHistory: [...clearance.activityHistory, historyEntry],
      updatedAt: now,
    };

    if (targetStage === "post_clearance") {
      patchData.clearanceCompletedAt = now;
      // Mark employee clearance completed
      await ctx.db.patch(clearance.employeeId, {
        clearanceCompleted: true,
        updatedAt: now,
      });
    }

    await ctx.db.patch(args.clearanceId, patchData);

    await audit(ctx, args.workspaceId, userId, "offboarding.stage_transition", {
      clearanceId: args.clearanceId,
      fromStage: currentStage,
      toStage: targetStage,
      reason: args.reason.trim(),
    });

    return { success: true, fromStage: currentStage, toStage: targetStage };
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// 5. UPDATE DEPARTMENTAL CLEARANCE CHECKLIST ITEM
// ─────────────────────────────────────────────────────────────────────────────
export const updateChecklistItem = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    clearanceId: v.id("offboardingClearances"),
    departmentKey: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("completed"),
      v.literal("blocked"),
    ),
    remarks: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const clearance = await ctx.db.get(args.clearanceId);
    if (!clearance || clearance.workspaceId !== args.workspaceId) {
      throw new ConvexError("Clearance record not found.");
    }

    const itemIndex = clearance.departmentChecklist.findIndex(
      (i) => i.departmentKey === args.departmentKey,
    );
    if (itemIndex === -1) {
      throw new ConvexError(`Checklist item for '${args.departmentKey}' not found.`);
    }

    // Require remarks when blocking an item
    if (args.status === "blocked" && (!args.remarks || !args.remarks.trim())) {
      throw new ConvexError("Remarks are required when marking a clearance item as Blocked.");
    }

    const now = Date.now();
    const actorName = await getActorName(ctx, userId);

    const updatedChecklist = [...clearance.departmentChecklist];
    const prevItem = updatedChecklist[itemIndex];
    if (!prevItem) {
      throw new ConvexError(`Checklist item at index ${itemIndex} not found.`);
    }

    updatedChecklist[itemIndex] = {
      departmentKey: prevItem.departmentKey,
      departmentLabel: prevItem.departmentLabel,
      responsibleOwner: prevItem.responsibleOwner,
      status: args.status,
      remarks: args.remarks?.trim() ?? prevItem.remarks,
      completedAt: args.status === "completed" ? now : undefined,
      completedBy: args.status === "completed" ? userId : undefined,
    };

    const historyEntry = {
      action: "checklist_update",
      fromStage: clearance.stage,
      toStage: clearance.stage,
      actorUserId: userId,
      actorName,
      remarks: `${prevItem.departmentLabel} marked as ${args.status.toUpperCase()}${args.remarks ? `: ${args.remarks.trim()}` : ""}`,
      timestamp: now,
    };

    await ctx.db.patch(args.clearanceId, {
      departmentChecklist: updatedChecklist,
      activityHistory: [...clearance.activityHistory, historyEntry],
      updatedAt: now,
    });

    await audit(ctx, args.workspaceId, userId, "offboarding.checklist_update", {
      clearanceId: args.clearanceId,
      departmentKey: args.departmentKey,
      previousStatus: prevItem.status,
      newStatus: args.status,
    });

    return { success: true, departmentKey: args.departmentKey, status: args.status };
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// 6. FINALIZE EXIT (Mark employee inactive / hasLeftOrganization)
// ─────────────────────────────────────────────────────────────────────────────
export const finalizeExitClosure = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    clearanceId: v.id("offboardingClearances"),
    fitForRehire: v.boolean(),
    finalRemarks: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const clearance = await ctx.db.get(args.clearanceId);
    if (!clearance || clearance.workspaceId !== args.workspaceId) {
      throw new ConvexError("Clearance record not found.");
    }

    if (clearance.stage !== "post_clearance") {
      throw new ConvexError("Exit can only be finalized once clearance is in 'post_clearance' stage.");
    }

    const emp = await ctx.db.get(clearance.employeeId);
    const member = emp?.userId
      ? await ctx.db
          .query("members")
          .withIndex("by_user_workspace", (q) =>
            q.eq("userId", emp.userId!).eq("workspaceId", args.workspaceId),
          )
          .unique()
      : null;

    // Idempotent repeat call check: if already finalized and access already revoked, return cleanly
    if (
      clearance.exitFinalizedAt &&
      emp?.status === "inactive" &&
      (!member || member.status === "suspended")
    ) {
      return { success: true, alreadyFinalized: true };
    }

    // A-06 / A-04: Prevent offboarding from leaving the workspace without a usable administrator
    if (
      member &&
      member.status !== "suspended" &&
      (member.role === "admin" || member.role === "owner")
    ) {
      await assertAnotherUsableAdminExists(
        ctx,
        args.workspaceId,
        member._id,
        "Cannot offboard the last usable administrator of the workspace",
      );
    }

    const now = Date.now();
    const actorName = await getActorName(ctx, userId);

    const historyEntry = {
      action: "exit_finalized",
      fromStage: "post_clearance",
      toStage: "post_clearance",
      actorUserId: userId,
      actorName,
      remarks: args.finalRemarks?.trim() || "Exit process finalized and employee deactivated.",
      timestamp: now,
    };

    await ctx.db.patch(args.clearanceId, {
      exitFinalizedAt: now,
      activityHistory: [...clearance.activityHistory, historyEntry],
      updatedAt: now,
    });

    // Mark employee inactive in employee directory
    await ctx.db.patch(clearance.employeeId, {
      status: "inactive",
      hasLeftOrganization: true,
      fitForRehire: args.fitForRehire,
      clearanceCompleted: true,
      updatedAt: now,
    });

    // A-04: Revoke tenant access for the offboarded employee in this workspace only
    if (member && member.status !== "suspended") {
      const previousRole = member.role;
      const previousStatus = member.status ?? "active";
      await ctx.db.patch(member._id, {
        status: "suspended",
        role: "member",
      });
      await audit(ctx, args.workspaceId, userId, "offboarding.access_revoked", {
        clearanceId: args.clearanceId,
        employeeId: clearance.employeeId,
        targetUserId: emp?.userId,
        previousRole,
        previousStatus,
        newRole: "member",
        newStatus: "suspended",
        timestamp: now,
      });
    }

    await audit(ctx, args.workspaceId, userId, "offboarding.exit_finalized", {
      clearanceId: args.clearanceId,
      employeeId: clearance.employeeId,
      fitForRehire: args.fitForRehire,
    });

    return { success: true };
  },
});
