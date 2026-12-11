import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { requireMember, requireRole } from "./orgs";
import { audit } from "./auditLog";

const ATTENDANCE_STATUS = v.union(
  v.literal("present"),
  v.literal("absent"),
  v.literal("half_day"),
  v.literal("paid_leave"),
  v.literal("unpaid_leave")
);

// List attendance records by workspace and date range or employee
export const list = query({
  args: {
    workspaceId: v.id("workspaces"),
    startDate: v.optional(v.string()), // "YYYY-MM-DD"
    endDate: v.optional(v.string()),   // "YYYY-MM-DD"
    employeeId: v.optional(v.id("employees")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    const m = await requireMember(ctx, userId, args.workspaceId);

    if (m.role === "member") {
      const me = await ctx.db
        .query("employees")
        .withIndex("by_workspace_user", (q) =>
          q.eq("workspaceId", args.workspaceId).eq("userId", userId)
        )
        .first();
      if (!me) return [];
      if (args.employeeId && args.employeeId !== me._id) {
        throw new ConvexError("Forbidden: You cannot view another employee's attendance records");
      }
      const records = await ctx.db
        .query("attendance")
        .withIndex("by_employee", (q) => q.eq("employeeId", me._id))
        .order("desc")
        .collect();
      return records.filter((r) => {
        if (args.startDate && r.date < args.startDate) return false;
        if (args.endDate && r.date > args.endDate) return false;
        return true;
      });
    }

    if (args.employeeId) {
      const records = await ctx.db
        .query("attendance")
        .withIndex("by_employee", (q) => q.eq("employeeId", args.employeeId!))
        .order("desc")
        .collect();

      return records.filter((r) => {
        if (args.startDate && r.date < args.startDate) return false;
        if (args.endDate && r.date > args.endDate) return false;
        return true;
      });
    }

    const records = await ctx.db
      .query("attendance")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .order("desc")
      .collect();

    return records.filter((r) => {
      if (args.startDate && r.date < args.startDate) return false;
      if (args.endDate && r.date > args.endDate) return false;
      return true;
    });
  },
});

// Summary for a date range (Restricted to HR / Admin / Owner)
export const summary = query({
  args: {
    workspaceId: v.id("workspaces"),
    startDate: v.string(), // "YYYY-MM-DD"
    endDate: v.string(),   // "YYYY-MM-DD"
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const records = await ctx.db
      .query("attendance")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const filtered = records.filter(
      (r) => r.date >= args.startDate && r.date <= args.endDate
    );

    const stats = {
      totalRecords: filtered.length,
      present: 0,
      absent: 0,
      halfDay: 0,
      paidLeave: 0,
      unpaidLeave: 0,
    };

    for (const r of filtered) {
      if (r.status === "present") stats.present++;
      else if (r.status === "absent") stats.absent++;
      else if (r.status === "half_day") stats.halfDay++;
      else if (r.status === "paid_leave") stats.paidLeave++;
      else if (r.status === "unpaid_leave") stats.unpaidLeave++;
    }

    return stats;
  },
});

// Mark/Update attendance record (Single day per employee)
export const mark = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
    date: v.string(), // "YYYY-MM-DD"
    status: ATTENDANCE_STATUS,
    checkInTime: v.optional(v.string()),
    checkOutTime: v.optional(v.string()),
    remarks: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const employee = await ctx.db.get(args.employeeId);
    if (!employee || employee.workspaceId !== args.workspaceId) {
      throw new ConvexError("Employee not found in workspace");
    }

    // Check existing
    const existing = await ctx.db
      .query("attendance")
      .withIndex("by_workspace_employee_date", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("employeeId", args.employeeId).eq("date", args.date)
      )
      .first();

    const now = Date.now();

    if (existing) {
      await ctx.db.patch(existing._id, {
        status: args.status,
        checkInTime: args.checkInTime,
        checkOutTime: args.checkOutTime,
        remarks: args.remarks,
        updatedAt: now,
      });
      await audit(ctx, args.workspaceId, userId, "attendance.update", {
        attendanceId: existing._id,
        employeeId: args.employeeId,
        date: args.date,
        status: args.status,
      });
      return existing._id;
    }

    const attendanceId = await ctx.db.insert("attendance", {
      workspaceId: args.workspaceId,
      employeeId: args.employeeId,
      date: args.date,
      status: args.status,
      checkInTime: args.checkInTime,
      checkOutTime: args.checkOutTime,
      remarks: args.remarks,
      createdAt: now,
      updatedAt: now,
    });

    await audit(ctx, args.workspaceId, userId, "attendance.create", {
      attendanceId,
      employeeId: args.employeeId,
      date: args.date,
      status: args.status,
    });

    return attendanceId;
  },
});

export const getMyAttendance = query({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(), // "YYYY-MM"
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireMember(ctx, userId, args.workspaceId);

    const me = await ctx.db
      .query("employees")
      .withIndex("by_workspace_user", (q) => q.eq("workspaceId", args.workspaceId).eq("userId", userId))
      .first();

    if (!me) return [];

    const startDate = `${args.periodMonth}-01`;
    const endDate = `${args.periodMonth}-31`;

    const records = await ctx.db
      .query("attendance")
      .withIndex("by_employee", (q) => q.eq("employeeId", me._id))
      .filter((q) =>
        q.and(
          q.eq(q.field("workspaceId"), args.workspaceId),
          q.gte(q.field("date"), startDate),
          q.lte(q.field("date"), endDate)
        )
      )
      .collect();

    return records.sort((a, b) => a.date.localeCompare(b.date));
  },
});

// ── Attendance Regularization Workflows ───────────────────────────────────────

export const submitRegularization = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    date: v.string(), // "YYYY-MM-DD"
    requestedStatus: ATTENDANCE_STATUS,
    checkInTime: v.optional(v.string()), // "HH:MM"
    checkOutTime: v.optional(v.string()), // "HH:MM"
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireMember(ctx, userId, args.workspaceId);

    const me = await ctx.db
      .query("employees")
      .withIndex("by_workspace_user", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("userId", userId),
      )
      .first();

    if (!me) {
      throw new ConvexError("No employee profile linked to your account.");
    }

    if (!args.reason.trim()) {
      throw new ConvexError("Please provide a valid reason for the regularization request.");
    }

    // Check for existing pending request for this date
    const existing = await ctx.db
      .query("attendanceRegularizations")
      .withIndex("by_employee_date", (q) =>
        q.eq("employeeId", me._id).eq("date", args.date),
      )
      .filter((q) => q.eq(q.field("status"), "pending"))
      .first();

    if (existing) {
      throw new ConvexError(
        `A pending attendance regularization request already exists for ${args.date}.`,
      );
    }

    const now = Date.now();
    const requestId = await ctx.db.insert("attendanceRegularizations", {
      workspaceId: args.workspaceId,
      employeeId: me._id,
      date: args.date,
      requestedStatus: args.requestedStatus,
      checkInTime: args.checkInTime,
      checkOutTime: args.checkOutTime,
      reason: args.reason.trim(),
      status: "pending",
      createdAt: now,
      updatedAt: now,
    });

    await audit(ctx, args.workspaceId, userId, "attendance.regularize_request", {
      requestId,
      date: args.date,
      requestedStatus: args.requestedStatus,
    });

    return requestId;
  },
});

export const listMyRegularizations = query({
  args: {
    workspaceId: v.id("workspaces"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireMember(ctx, userId, args.workspaceId);

    const me = await ctx.db
      .query("employees")
      .withIndex("by_workspace_user", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("userId", userId),
      )
      .first();

    if (!me) return [];

    return await ctx.db
      .query("attendanceRegularizations")
      .withIndex("by_employee", (q) => q.eq("employeeId", me._id))
      .filter((q) => q.eq(q.field("workspaceId"), args.workspaceId))
      .order("desc")
      .collect();
  },
});

export const cancelMyRegularization = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    requestId: v.id("attendanceRegularizations"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireMember(ctx, userId, args.workspaceId);

    const me = await ctx.db
      .query("employees")
      .withIndex("by_workspace_user", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("userId", userId),
      )
      .first();

    if (!me) throw new ConvexError("Employee profile not linked.");

    const req = await ctx.db.get(args.requestId);
    if (!req || req.workspaceId !== args.workspaceId || req.employeeId !== me._id) {
      throw new ConvexError("Regularization request not found.");
    }

    if (req.status !== "pending") {
      throw new ConvexError(`Cannot cancel a request that is already ${req.status}.`);
    }

    await ctx.db.patch(args.requestId, {
      status: "cancelled",
      updatedAt: Date.now(),
    });

    await audit(ctx, args.workspaceId, userId, "attendance.regularize_cancel", {
      requestId: args.requestId,
    });
  },
});

export const reviewRegularization = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    requestId: v.id("attendanceRegularizations"),
    status: v.union(v.literal("approved"), v.literal("rejected")),
    reviewRemarks: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const req = await ctx.db.get(args.requestId);
    if (!req || req.workspaceId !== args.workspaceId) {
      throw new ConvexError("Regularization request not found.");
    }

    if (req.status !== "pending") {
      throw new ConvexError(`Cannot review a request that is already ${req.status}.`);
    }

    const now = Date.now();
    await ctx.db.patch(args.requestId, {
      status: args.status,
      reviewedBy: userId,
      reviewRemarks: args.reviewRemarks,
      reviewedAt: now,
      updatedAt: now,
    });

    // If approved, update or insert into attendance table with admin authorization
    if (args.status === "approved") {
      const existing = await ctx.db
        .query("attendance")
        .withIndex("by_workspace_employee_date", (q) =>
          q.eq("workspaceId", args.workspaceId).eq("employeeId", req.employeeId).eq("date", req.date),
        )
        .first();

      if (existing) {
        await ctx.db.patch(existing._id, {
          status: req.requestedStatus,
          checkInTime: req.checkInTime,
          checkOutTime: req.checkOutTime,
          remarks: `Regularized: ${req.reason}`,
          updatedAt: now,
        });
      } else {
        await ctx.db.insert("attendance", {
          workspaceId: req.workspaceId,
          employeeId: req.employeeId,
          date: req.date,
          status: req.requestedStatus,
          checkInTime: req.checkInTime,
          checkOutTime: req.checkOutTime,
          remarks: `Regularized: ${req.reason}`,
          createdAt: now,
          updatedAt: now,
        });
      }
    }

    await audit(ctx, args.workspaceId, userId, "attendance.regularize_review", {
      requestId: args.requestId,
      status: args.status,
    });
  },
});



// ==========================================
// STEP 2.3: SHIFT & PUNCH PAIRING ENGINE
// ==========================================

export const createShift = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    name: v.string(),
    code: v.string(),
    startTime: v.string(),
    endTime: v.string(),
    isOvernight: v.boolean(),
    gracePeriodMinutes: v.optional(v.number()),
    halfDayThresholdHours: v.optional(v.number()),
    fullDayThresholdHours: v.optional(v.number()),
    breakDeductionRule: v.optional(
      v.union(
        v.literal("fixed_break"),
        v.literal("measured_breaks"),
        v.literal("whichever_is_greater"),
      ),
    ),
    fixedBreakMinutes: v.optional(v.number()),
    isDefault: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const cleanCode = args.code.trim().toUpperCase();
    const existing = await ctx.db
      .query("shifts")
      .withIndex("by_workspace_code", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("code", cleanCode),
      )
      .first();
    if (existing) {
      throw new ConvexError("Shift with code " + cleanCode + " already exists in this workspace");
    }
    const now = Date.now();
    const shiftId = await ctx.db.insert("shifts", {
      workspaceId: args.workspaceId,
      name: args.name.trim(),
      code: cleanCode,
      startTime: args.startTime,
      endTime: args.endTime,
      isOvernight: args.isOvernight,
      gracePeriodMinutes: args.gracePeriodMinutes ?? 15,
      halfDayThresholdHours: args.halfDayThresholdHours ?? 4,
      fullDayThresholdHours: args.fullDayThresholdHours ?? 8,
      breakDeductionRule: args.breakDeductionRule ?? "whichever_is_greater",
      fixedBreakMinutes: args.fixedBreakMinutes ?? 60,
      isDefault: args.isDefault ?? false,
      createdAt: now,
      updatedAt: now,
    });
    return shiftId;
  },
});

export const assignShift = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
    shiftId: v.id("shifts"),
    effectiveFrom: v.string(),
    effectiveTo: v.optional(v.string()),
    createdById: v.optional(v.id("users")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const employee = await ctx.db.get(args.employeeId);
    if (!employee || employee.workspaceId !== args.workspaceId) {
      throw new ConvexError("Employee not found in this workspace");
    }
    const shift = await ctx.db.get(args.shiftId);
    if (!shift || shift.workspaceId !== args.workspaceId) {
      throw new ConvexError("Shift not found in this workspace");
    }

    const now = Date.now();
    const assignmentId = await ctx.db.insert("shiftAssignments", {
      workspaceId: args.workspaceId,
      employeeId: args.employeeId,
      shiftId: args.shiftId,
      effectiveFrom: args.effectiveFrom,
      effectiveTo: args.effectiveTo,
      createdById: userId,
      createdAt: now,
      updatedAt: now,
    });
    return assignmentId;
  },
});

export const listShiftAssignments = query({
  args: {
    workspaceId: v.id("workspaces"),
    month: v.optional(v.string()), // "YYYY-MM"
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    const member = await requireMember(ctx, userId, args.workspaceId);
    const effectiveRole = member.role === "owner" ? "admin" : member.role;

    let assignments = await ctx.db
      .query("shiftAssignments")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    if (effectiveRole !== "admin") {
      const me = await ctx.db
        .query("employees")
        .withIndex("by_workspace_user", (q) =>
          q.eq("workspaceId", args.workspaceId).eq("userId", userId),
        )
        .first();
      if (!me) return [];
      assignments = assignments.filter((a) => a.employeeId === me._id);
    }

    const shifts = await ctx.db
      .query("shifts")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const shiftMap = new Map(shifts.map((s) => [s._id, s]));

    return assignments.map((a) => ({
      ...a,
      shift: shiftMap.get(a.shiftId) ?? null,
    }));
  },
});

// Admin Query: List all attendance regularizations with employee details and status filtering
export const listRegularizationsAdmin = query({
  args: {
    workspaceId: v.id("workspaces"),
    status: v.optional(
      v.union(
        v.literal("pending"),
        v.literal("approved"),
        v.literal("rejected"),
        v.literal("cancelled"),
      ),
    ),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    let regularizations = await ctx.db
      .query("attendanceRegularizations")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .order("desc")
      .collect();

    if (args.status) {
      regularizations = regularizations.filter((r) => r.status === args.status);
    }

    const employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const empMap = new Map(employees.map((e) => [e._id, e]));

    return regularizations.map((r) => {
      const emp = empMap.get(r.employeeId);
      return {
        ...r,
        employeeName: emp ? `${emp.firstName} ${emp.lastName}`.trim() : "Unknown Employee",
        employeeCode: emp?.employeeIdNumber ?? r.employeeId.slice(-6).toUpperCase(),
        department: emp?.department ?? "General",
        designation: emp?.designation ?? "Associate",
      };
    });
  },
});

// Admin Query: List attendance exceptions across the workspace for given date range
export const listExceptionsAdmin = query({
  args: {
    workspaceId: v.id("workspaces"),
    startDate: v.string(), // "YYYY-MM-DD"
    endDate: v.string(), // "YYYY-MM-DD"
    exceptionType: v.optional(v.string()),
    status: v.optional(v.string()), // "unresolved" | "resolved"
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const records = await ctx.db
      .query("attendance")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const dateFiltered = records.filter(
      (r) => r.date >= args.startDate && r.date <= args.endDate,
    );

    const employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const empMap = new Map(employees.map((e) => [e._id, e]));

    const shifts = await ctx.db
      .query("shifts")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const shiftMap = new Map(shifts.map((s) => [s._id, s]));

    const exceptions: Array<{
      _id: string;
      attendanceId: string;
      employeeId: string;
      employeeName: string;
      employeeCode: string;
      department: string;
      designation: string;
      date: string;
      exceptionType: "missing_in" | "missing_out" | "late_in" | "early_out" | "single_punch" | "shift_mismatch";
      scheduledShift: string;
      checkInTime?: string;
      checkOutTime?: string;
      details: string;
      status: "unresolved" | "resolved";
      remarks?: string;
    }> = [];

    for (const r of dateFiltered) {
      const emp = empMap.get(r.employeeId);
      const shift = r.shiftId ? shiftMap.get(r.shiftId) : null;
      const shiftName = shift ? `${shift.name} (${shift.startTime}-${shift.endTime})` : "General Shift (09:00-18:00)";

      // Missing in
      if (r.completionStatus === "missing_in" || (!r.checkInTime && r.checkOutTime)) {
        exceptions.push({
          _id: `${r._id}-missing_in`,
          attendanceId: r._id,
          employeeId: r.employeeId,
          employeeName: emp ? `${emp.firstName} ${emp.lastName}`.trim() : "Employee",
          employeeCode: emp?.employeeIdNumber ?? r.employeeId.slice(-6).toUpperCase(),
          department: emp?.department ?? "General",
          designation: emp?.designation ?? "Associate",
          date: r.date,
          exceptionType: "missing_in",
          scheduledShift: shiftName,
          checkInTime: undefined,
          checkOutTime: r.checkOutTime,
          details: "Missing punch-in timestamp.",
          status: r.remarks?.includes("Resolved:") ? "resolved" : "unresolved",
          remarks: r.remarks,
        });
      }

      // Missing out or single punch
      if (r.completionStatus === "missing_out" || r.completionStatus === "single_punch" || (r.checkInTime && !r.checkOutTime)) {
        exceptions.push({
          _id: `${r._id}-missing_out`,
          attendanceId: r._id,
          employeeId: r.employeeId,
          employeeName: emp ? `${emp.firstName} ${emp.lastName}`.trim() : "Employee",
          employeeCode: emp?.employeeIdNumber ?? r.employeeId.slice(-6).toUpperCase(),
          department: emp?.department ?? "General",
          designation: emp?.designation ?? "Associate",
          date: r.date,
          exceptionType: r.completionStatus === "single_punch" ? "single_punch" : "missing_out",
          scheduledShift: shiftName,
          checkInTime: r.checkInTime,
          checkOutTime: undefined,
          details: "Missing punch-out timestamp or single punch recorded.",
          status: r.remarks?.includes("Resolved:") ? "resolved" : "unresolved",
          remarks: r.remarks,
        });
      }

      // Late In
      if (r.lateInMinutes && r.lateInMinutes > 0) {
        exceptions.push({
          _id: `${r._id}-late_in`,
          attendanceId: r._id,
          employeeId: r.employeeId,
          employeeName: emp ? `${emp.firstName} ${emp.lastName}`.trim() : "Employee",
          employeeCode: emp?.employeeIdNumber ?? r.employeeId.slice(-6).toUpperCase(),
          department: emp?.department ?? "General",
          designation: emp?.designation ?? "Associate",
          date: r.date,
          exceptionType: "late_in",
          scheduledShift: shiftName,
          checkInTime: r.checkInTime,
          checkOutTime: r.checkOutTime,
          details: `Arrived ${r.lateInMinutes} minutes late past grace period.`,
          status: r.remarks?.includes("Resolved:") ? "resolved" : "unresolved",
          remarks: r.remarks,
        });
      }

      // Early Out
      if (r.earlyOutMinutes && r.earlyOutMinutes > 0) {
        exceptions.push({
          _id: `${r._id}-early_out`,
          attendanceId: r._id,
          employeeId: r.employeeId,
          employeeName: emp ? `${emp.firstName} ${emp.lastName}`.trim() : "Employee",
          employeeCode: emp?.employeeIdNumber ?? r.employeeId.slice(-6).toUpperCase(),
          department: emp?.department ?? "General",
          designation: emp?.designation ?? "Associate",
          date: r.date,
          exceptionType: "early_out",
          scheduledShift: shiftName,
          checkInTime: r.checkInTime,
          checkOutTime: r.checkOutTime,
          details: `Departed ${r.earlyOutMinutes} minutes before shift end.`,
          status: r.remarks?.includes("Resolved:") ? "resolved" : "unresolved",
          remarks: r.remarks,
        });
      }
    }

    let filtered = exceptions;
    if (args.exceptionType && args.exceptionType !== "all") {
      filtered = filtered.filter((e) => e.exceptionType === args.exceptionType);
    }
    if (args.status && args.status !== "all") {
      filtered = filtered.filter((e) => e.status === args.status);
    }

    return filtered.sort((a, b) => b.date.localeCompare(a.date));
  },
});

// Admin Mutation: Resolve Attendance Exception with Audit Trail
export const resolveExceptionAdmin = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    attendanceId: v.id("attendance"),
    correctedStatus: ATTENDANCE_STATUS,
    checkInTime: v.optional(v.string()),
    checkOutTime: v.optional(v.string()),
    resolutionReason: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const record = await ctx.db.get(args.attendanceId);
    if (!record || record.workspaceId !== args.workspaceId) {
      throw new ConvexError("Attendance record not found.");
    }

    if (!args.resolutionReason.trim()) {
      throw new ConvexError("Resolution reason is mandatory for manual exception correction.");
    }

    const now = Date.now();
    await ctx.db.patch(args.attendanceId, {
      status: args.correctedStatus,
      checkInTime: args.checkInTime ?? record.checkInTime,
      checkOutTime: args.checkOutTime ?? record.checkOutTime,
      completionStatus: "complete",
      remarks: `Resolved: ${args.resolutionReason.trim()} (by Admin)`,
      updatedAt: now,
    });

    await audit(ctx, args.workspaceId, userId, "attendance.exception_resolved", {
      attendanceId: args.attendanceId,
      employeeId: record.employeeId,
      date: record.date,
      correctedStatus: args.correctedStatus,
      reason: args.resolutionReason.trim(),
    });

    return { success: true };
  },
});

// Admin Query: Attendance Processing Readiness Overview & Historical Runs
export const getProcessingOverview = query({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(), // "YYYY-MM"
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const startDate = `${args.periodMonth}-01`;
    const endDate = `${args.periodMonth}-31`;

    const activeEmployees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .filter((q) => q.eq(q.field("status"), "active"))
      .collect();

    const attendanceRecords = await ctx.db
      .query("attendance")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const periodAttendance = attendanceRecords.filter(
      (r) => r.date >= startDate && r.date <= endDate,
    );

    const pendingRegularizations = await ctx.db
      .query("attendanceRegularizations")
      .withIndex("by_workspace_status", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("status", "pending"),
      )
      .collect();

    const periodPendingRegs = pendingRegularizations.filter(
      (r) => r.date >= startDate && r.date <= endDate,
    );

    const missingPunchCount = periodAttendance.filter(
      (r) =>
        r.completionStatus === "missing_in" ||
        r.completionStatus === "missing_out" ||
        r.completionStatus === "single_punch",
    ).length;

    const distinctEmployeesWithRecords = new Set(periodAttendance.map((r) => r.employeeId));

    const runs = await ctx.db
      .query("attendanceProcessingRuns")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .order("desc")
      .collect();

    const periodRuns = runs.filter((r) => r.periodMonth === args.periodMonth);
    const lastRun = periodRuns.length > 0 ? periodRuns[0] : (runs.length > 0 ? runs[0] : null);

    return {
      periodMonth: args.periodMonth,
      startDate,
      endDate,
      totalActiveEmployees: activeEmployees.length,
      processedEmployees: distinctEmployeesWithRecords.size,
      pendingEmployees: Math.max(0, activeEmployees.length - distinctEmployeesWithRecords.size),
      missingPunchExceptions: missingPunchCount,
      unresolvedRegularizations: periodPendingRegs.length,
      processingStatus: lastRun?.status ?? "pending_review",
      lastProcessingTimestamp: lastRun?.completedAt ?? lastRun?.startedAt ?? null,
      recentRuns: runs.slice(0, 10),
    };
  },
});

// Admin Mutation: Execute Safe Attendance Processing
export const executeAttendanceProcessing = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(), // "YYYY-MM"
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const startDate = `${args.periodMonth}-01`;
    const endDate = `${args.periodMonth}-31`;

    const activeEmployees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .filter((q) => q.eq(q.field("status"), "active"))
      .collect();

    const now = Date.now();

    // Check for in_progress run idempotency
    const inProgress = await ctx.db
      .query("attendanceProcessingRuns")
      .withIndex("by_workspace_period", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("periodMonth", args.periodMonth),
      )
      .filter((q) => q.eq(q.field("status"), "in_progress"))
      .first();

    if (inProgress) {
      throw new ConvexError(
        `An attendance processing execution is already in progress for period ${args.periodMonth}.`,
      );
    }

    const runId = await ctx.db.insert("attendanceProcessingRuns", {
      workspaceId: args.workspaceId,
      periodMonth: args.periodMonth,
      startDate,
      endDate,
      totalEmployees: activeEmployees.length,
      processedCount: 0,
      successCount: 0,
      failureCount: 0,
      exceptionsFound: 0,
      status: "in_progress",
      initiatedBy: userId,
      startedAt: now,
      notes: args.notes?.trim() || "Batch monthly attendance recalculation and closure",
    });

    let successCount = 0;
    let exceptionsFound = 0;

    for (const emp of activeEmployees) {
      const records = await ctx.db
        .query("attendance")
        .withIndex("by_employee", (q) => q.eq("employeeId", emp._id))
        .filter((q) =>
          q.and(
            q.eq(q.field("workspaceId"), args.workspaceId),
            q.gte(q.field("date"), startDate),
            q.lte(q.field("date"), endDate),
          ),
        )
        .collect();

      for (const r of records) {
        if (
          r.completionStatus === "missing_in" ||
          r.completionStatus === "missing_out" ||
          r.completionStatus === "single_punch"
        ) {
          exceptionsFound++;
        }
      }

      successCount++;
    }

    const completedAt = Date.now();
    await ctx.db.patch(runId, {
      processedCount: activeEmployees.length,
      successCount,
      failureCount: 0,
      exceptionsFound,
      status: "completed",
      completedAt,
    });

    await audit(ctx, args.workspaceId, userId, "attendance.processing_executed", {
      runId,
      periodMonth: args.periodMonth,
      totalEmployees: activeEmployees.length,
      exceptionsFound,
      status: "completed",
    });

    return {
      runId,
      status: "completed",
      totalEmployees: activeEmployees.length,
      exceptionsFound,
    };
  },
});

export const listShifts = query({
  args: {
    workspaceId: v.id("workspaces"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireMember(ctx, userId, args.workspaceId);

    return await ctx.db
      .query("shifts")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
  },
});

export const processPunchesForShiftCycle = internalMutation({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
    shiftDate: v.string(),
  },
  handler: async (ctx, args) => {
    const employee = await ctx.db.get(args.employeeId);
    if (!employee || employee.workspaceId !== args.workspaceId) {
      throw new ConvexError("Employee not found or tenant mismatch");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    const timeZone = (workspace as any)?.timezone || "Asia/Kolkata";

    const existingAttendance = await ctx.db
      .query("attendance")
      .withIndex("by_workspace_employee_date", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("employeeId", args.employeeId).eq("date", args.shiftDate),
      )
      .first();

    if (existingAttendance && existingAttendance.source === "regularized") {
      return { skipped: true, reason: "Attendance record is regularized" };
    }

    const assignments = await ctx.db
      .query("shiftAssignments")
      .withIndex("by_workspace_employee", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("employeeId", args.employeeId),
      )
      .collect();

    let assignedShift = null;
    for (const a of assignments) {
      if (a.effectiveFrom <= args.shiftDate && (!a.effectiveTo || a.effectiveTo >= args.shiftDate)) {
        assignedShift = await ctx.db.get(a.shiftId);
        if (assignedShift) break;
      }
    }

    const shift = assignedShift || {
      _id: undefined,
      name: "General Shift",
      code: "GEN",
      startTime: "09:00",
      endTime: "18:00",
      isOvernight: false,
      gracePeriodMinutes: 15,
      halfDayThresholdHours: 4,
      fullDayThresholdHours: 8,
      breakDeductionRule: "whichever_is_greater" as const,
      fixedBreakMinutes: 60,
    };

    const [startH, startM] = shift.startTime.split(":").map(Number);
    const [endH, endM] = shift.endTime.split(":").map(Number);

    const shiftStart = new Date(args.shiftDate + "T00:00:00.000Z");
    shiftStart.setUTCHours(startH ?? 9, startM ?? 0, 0, 0);

    const nextDateObj = new Date(args.shiftDate + "T00:00:00.000Z");
    nextDateObj.setUTCDate(nextDateObj.getUTCDate() + 1);
    const nextDateStr = nextDateObj.toISOString().slice(0, 10);

    let windowStart = shiftStart.getTime() - 2 * 60 * 60 * 1000;
    let windowEnd: number;

    if (shift.isOvernight) {
      const shiftEnd = new Date(nextDateStr + "T00:00:00.000Z");
      shiftEnd.setUTCHours(endH ?? 18, endM ?? 0, 0, 0);
      windowEnd = shiftEnd.getTime() + 4 * 60 * 60 * 1000;
    } else {
      const shiftEnd = new Date(args.shiftDate + "T00:00:00.000Z");
      shiftEnd.setUTCHours(endH ?? 18, endM ?? 0, 0, 0);
      windowEnd = shiftEnd.getTime() + 4 * 60 * 60 * 1000;
    }

    const punchesDay1 = await ctx.db
      .query("rawPunchLogs")
      .withIndex("by_workspace_employee_date", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("employeeId", args.employeeId).eq("punchDate", args.shiftDate),
      )
      .collect();

    let punchesDay2: any[] = [];
    if (shift.isOvernight) {
      punchesDay2 = await ctx.db
        .query("rawPunchLogs")
        .withIndex("by_workspace_employee_date", (q) =>
          q.eq("workspaceId", args.workspaceId).eq("employeeId", args.employeeId).eq("punchDate", nextDateStr),
        )
        .collect();
    }

    const allPunches = [...punchesDay1, ...punchesDay2]
      .filter((p) => p.punchTimestamp >= windowStart && p.punchTimestamp <= windowEnd)
      .sort((a, b) => a.punchTimestamp - b.punchTimestamp);

    const debouncedPunches: typeof allPunches = [];
    for (const p of allPunches) {
      if (debouncedPunches.length === 0) {
        debouncedPunches.push(p);
      } else {
        const last = debouncedPunches[debouncedPunches.length - 1];
        if (p.punchTimestamp - last.punchTimestamp >= 60 * 1000) {
          debouncedPunches.push(p);
        }
      }
    }

    const now = Date.now();

    if (debouncedPunches.length === 0) {
      const dayOfWeek = new Date(args.shiftDate + "T00:00:00.000Z").getUTCDay();
      // Weekend Policy (System Settings > Leave): Off/Working per week of month; default Sunday off.
      const policy = (
        await ctx.db
          .query("parityConfig")
          .withIndex("by_ws_key", (q) =>
            q.eq("workspaceId", args.workspaceId).eq("key", "settings.leave.weekend-policy"),
          )
          .unique()
      )?.value as { sat?: string[]; sun?: string[] } | undefined;
      const week = Math.ceil(Number(args.shiftDate.slice(8, 10)) / 7) - 1;
      const isWeekOff =
        dayOfWeek === 0
          ? (policy?.sun?.[week] ?? "Off") === "Off"
          : dayOfWeek === 6 && policy?.sat?.[week] === "Off";

      const leave = await ctx.db
        .query("leaveRequests")
        .withIndex("by_employee", (q) => q.eq("employeeId", args.employeeId))
        .filter((q) =>
          q.and(
            q.eq(q.field("status"), "approved"),
            q.lte(q.field("startDate"), args.shiftDate),
            q.gte(q.field("endDate"), args.shiftDate),
          ),
        )
        .first();

      const holiday = await ctx.db
        .query("holidays")
        .withIndex("by_workspace_date", (q) =>
          q.eq("workspaceId", args.workspaceId).eq("date", args.shiftDate),
        )
        .first();

      let autoStatus: "absent" | "weekly_off" | "holiday" | "paid_leave" = "absent";
      if (leave) {
        autoStatus = "paid_leave";
      } else if (holiday) {
        autoStatus = "holiday";
      } else if (isWeekOff) {
        autoStatus = "weekly_off";
      }

      const record = {
        workspaceId: args.workspaceId,
        employeeId: args.employeeId,
        date: args.shiftDate,
        status: autoStatus,
        source: "biometric" as const,
        completionStatus: "single_punch" as const,
        workDurationHours: 0,
        actualBreakMinutes: 0,
        deductedBreakMinutes: 0,
        lateInMinutes: 0,
        earlyOutMinutes: 0,
        shiftId: shift._id,
        timezone: timeZone,
        updatedAt: now,
      };

      if (existingAttendance) {
        await ctx.db.patch(existingAttendance._id, record);
      } else {
        await ctx.db.insert("attendance", { ...record, createdAt: now });
      }
      return { status: autoStatus, totalWorkMinutes: 0, completionStatus: "single_punch" };
    }

    const checkIns = debouncedPunches.filter((p) => p.punchType === "check_in");
    const checkOuts = debouncedPunches.filter((p) => p.punchType === "check_out");
    const breakOuts = debouncedPunches.filter((p) => p.punchType === "break_out");
    const breakIns = debouncedPunches.filter((p) => p.punchType === "break_in");

    let firstIn = checkIns.length > 0 ? checkIns[0] : null;
    let lastOut = checkOuts.length > 0 ? checkOuts[checkOuts.length - 1] : null;

    let completionStatus: "complete" | "missing_in" | "missing_out" | "single_punch" = "complete";
    if (!firstIn && !lastOut) {
      if (debouncedPunches.length === 1) {
        firstIn = debouncedPunches[0];
        completionStatus = "single_punch";
      } else {
        firstIn = debouncedPunches[0];
        lastOut = debouncedPunches[debouncedPunches.length - 1];
        completionStatus = "complete";
      }
    } else if (firstIn && !lastOut) {
      if (debouncedPunches.length === 1) {
        completionStatus = "single_punch";
      } else {
        completionStatus = "missing_out";
      }
    } else if (!firstIn && lastOut) {
      completionStatus = "missing_in";
    }

    let measuredBreaks = 0;
    const minBreaks = Math.min(breakOuts.length, breakIns.length);
    for (let i = 0; i < minBreaks; i++) {
      if (breakIns[i].punchTimestamp > breakOuts[i].punchTimestamp) {
        measuredBreaks += Math.floor(
          (breakIns[i].punchTimestamp - breakOuts[i].punchTimestamp) / (60 * 1000),
        );
      }
    }

    let finalBreakMinutes = 0;
    const rule = shift.breakDeductionRule || "whichever_is_greater";
    if (rule === "fixed_break") {
      finalBreakMinutes = shift.fixedBreakMinutes || 0;
    } else if (rule === "measured_breaks") {
      finalBreakMinutes = measuredBreaks;
    } else if (rule === "whichever_is_greater") {
      finalBreakMinutes = Math.max(measuredBreaks, shift.fixedBreakMinutes || 0);
    }

    let grossWorkMinutes = 0;
    if (firstIn && lastOut && lastOut.punchTimestamp > firstIn.punchTimestamp) {
      grossWorkMinutes = Math.floor(
        (lastOut.punchTimestamp - firstIn.punchTimestamp) / (60 * 1000),
      );
    }

    const totalWorkMinutes = Math.max(0, grossWorkMinutes - finalBreakMinutes);
    const workDurationHours = Math.round((totalWorkMinutes / 60) * 100) / 100;

    let lateInMinutes = 0;
    let earlyOutMinutes = 0;

    if (firstIn) {
      const diffMs = firstIn.punchTimestamp - shiftStart.getTime();
      const diffMinutes = Math.floor(diffMs / (60 * 1000));
      if (diffMinutes > (shift.gracePeriodMinutes || 0)) {
        lateInMinutes = diffMinutes;
      }
    }

    if (lastOut) {
      let shiftEndTarget: Date;
      if (shift.isOvernight) {
        shiftEndTarget = new Date(nextDateStr + "T00:00:00.000Z");
        shiftEndTarget.setUTCHours(endH ?? 18, endM ?? 0, 0, 0);
      } else {
        shiftEndTarget = new Date(args.shiftDate + "T00:00:00.000Z");
        shiftEndTarget.setUTCHours(endH ?? 18, endM ?? 0, 0, 0);
      }
      const diffMs = shiftEndTarget.getTime() - lastOut.punchTimestamp;
      const diffMinutes = Math.floor(diffMs / (60 * 1000));
      if (diffMinutes > 0) {
        earlyOutMinutes = diffMinutes;
      }
    }

    let status: "present" | "half_day" | "absent" = "absent";
    const totalHours = totalWorkMinutes / 60;
    if (totalHours >= (shift.fullDayThresholdHours || 8)) {
      status = "present";
    } else if (totalHours >= (shift.halfDayThresholdHours || 4)) {
      status = "half_day";
    } else {
      status = "absent";
    }

    const checkInTimeStr = firstIn
      ? new Date(firstIn.punchTimestamp).toISOString().substring(11, 16)
      : undefined;
    const checkOutTimeStr = lastOut
      ? new Date(lastOut.punchTimestamp).toISOString().substring(11, 16)
      : undefined;

    const record = {
      workspaceId: args.workspaceId,
      employeeId: args.employeeId,
      date: args.shiftDate,
      status,
      checkInTime: checkInTimeStr,
      checkOutTime: checkOutTimeStr,
      source: "biometric" as const,
      completionStatus,
      workDurationHours,
      actualBreakMinutes: measuredBreaks,
      deductedBreakMinutes: finalBreakMinutes,
      lateInMinutes,
      earlyOutMinutes,
      shiftId: shift._id,
      timezone: timeZone,
      updatedAt: now,
    };

    if (existingAttendance) {
      await ctx.db.patch(existingAttendance._id, record);
    } else {
      await ctx.db.insert("attendance", { ...record, createdAt: now });
    }

    return {
      status,
      completionStatus,
      totalWorkMinutes,
      workDurationHours,
      breakDurationMinutes: finalBreakMinutes,
      lateInMinutes,
      earlyOutMinutes,
    };
  },
});
