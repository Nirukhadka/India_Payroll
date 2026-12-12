import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { audit } from "./auditLog";
import { requireRole } from "./orgs";
import { requireActiveSession } from "./sessions";

async function assertEmployeeInWorkspace(
  ctx: { db: any },
  workspaceId: any,
  employeeId: any,
) {
  const emp = await ctx.db.get(employeeId);
  if (!emp || emp.workspaceId !== workspaceId) {
    throw new ConvexError("Employee not found in this workspace");
  }
  return emp;
}

// ── Card Details ─────────────────────────────────────────────────────────────

export const listCards = query({
  args: { workspaceId: v.id("workspaces"), employeeId: v.id("employees") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    await assertEmployeeInWorkspace(ctx, args.workspaceId, args.employeeId);
    return await ctx.db
      .query("employeeCards")
      .withIndex("by_workspace_employee", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("employeeId", args.employeeId),
      )
      .collect();
  },
});

export const addCard = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
    cardType: v.string(),
    cardNumber: v.string(),
    issueDate: v.optional(v.string()),
    expiryDate: v.optional(v.string()),
    status: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    await assertEmployeeInWorkspace(ctx, args.workspaceId, args.employeeId);

    if (!args.cardType.trim() || !args.cardNumber.trim()) {
      throw new ConvexError("Card type and card number are required");
    }
    if (args.issueDate && args.expiryDate && args.expiryDate < args.issueDate) {
      throw new ConvexError("Expiry date cannot be earlier than issue date");
    }

    const now = Date.now();
    const id = await ctx.db.insert("employeeCards", {
      workspaceId: args.workspaceId,
      employeeId: args.employeeId,
      cardType: args.cardType.trim(),
      cardNumber: args.cardNumber.trim(),
      issueDate: args.issueDate?.trim() || undefined,
      expiryDate: args.expiryDate?.trim() || undefined,
      status: args.status.trim() || "Active",
      createdAt: now,
      updatedAt: now,
    });
    await audit(ctx, args.workspaceId, userId, "employee.card_added", {
      employeeId: args.employeeId,
      cardId: id,
    });
    return id;
  },
});

export const updateCard = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    cardId: v.id("employeeCards"),
    cardType: v.string(),
    cardNumber: v.string(),
    issueDate: v.optional(v.string()),
    expiryDate: v.optional(v.string()),
    status: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const existing = await ctx.db.get(args.cardId);
    if (!existing || existing.workspaceId !== args.workspaceId) {
      throw new ConvexError("Card record not found");
    }
    if (!args.cardType.trim() || !args.cardNumber.trim()) {
      throw new ConvexError("Card type and card number are required");
    }
    if (args.issueDate && args.expiryDate && args.expiryDate < args.issueDate) {
      throw new ConvexError("Expiry date cannot be earlier than issue date");
    }

    await ctx.db.patch(args.cardId, {
      cardType: args.cardType.trim(),
      cardNumber: args.cardNumber.trim(),
      issueDate: args.issueDate?.trim() || undefined,
      expiryDate: args.expiryDate?.trim() || undefined,
      status: args.status.trim() || "Active",
      updatedAt: Date.now(),
    });
    await audit(ctx, args.workspaceId, userId, "employee.card_updated", {
      cardId: args.cardId,
    });
    return { success: true };
  },
});

export const deleteCard = mutation({
  args: { workspaceId: v.id("workspaces"), cardId: v.id("employeeCards") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const existing = await ctx.db.get(args.cardId);
    if (!existing || existing.workspaceId !== args.workspaceId) {
      throw new ConvexError("Card record not found");
    }
    await ctx.db.delete(args.cardId);
    await audit(ctx, args.workspaceId, userId, "employee.card_deleted", {
      cardId: args.cardId,
    });
    return { success: true };
  },
});

// ── Passport & Visa ──────────────────────────────────────────────────────────

export const listPassportsVisas = query({
  args: { workspaceId: v.id("workspaces"), employeeId: v.id("employees") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    await assertEmployeeInWorkspace(ctx, args.workspaceId, args.employeeId);
    return await ctx.db
      .query("employeePassportsVisas")
      .withIndex("by_workspace_employee", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("employeeId", args.employeeId),
      )
      .collect();
  },
});

export const addPassportVisa = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
    recordType: v.union(v.literal("passport"), v.literal("visa")),
    holderName: v.string(),
    country: v.string(),
    documentNumber: v.string(),
    documentType: v.optional(v.string()),
    issuePlace: v.optional(v.string()),
    issueDate: v.string(),
    validTill: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    await assertEmployeeInWorkspace(ctx, args.workspaceId, args.employeeId);

    if (
      !args.holderName.trim() ||
      !args.country.trim() ||
      !args.documentNumber.trim() ||
      !args.issueDate.trim() ||
      !args.validTill.trim()
    ) {
      throw new ConvexError("All required passport/visa fields must be filled");
    }
    if (args.validTill < args.issueDate) {
      throw new ConvexError("Valid Till date cannot be earlier than Issue Date");
    }

    const now = Date.now();
    const id = await ctx.db.insert("employeePassportsVisas", {
      workspaceId: args.workspaceId,
      employeeId: args.employeeId,
      recordType: args.recordType,
      holderName: args.holderName.trim(),
      country: args.country.trim(),
      documentNumber: args.documentNumber.trim(),
      documentType: args.documentType?.trim() || undefined,
      issuePlace: args.issuePlace?.trim() || undefined,
      issueDate: args.issueDate.trim(),
      validTill: args.validTill.trim(),
      createdAt: now,
      updatedAt: now,
    });
    await audit(ctx, args.workspaceId, userId, "employee.passport_visa_added", {
      employeeId: args.employeeId,
      recordType: args.recordType,
      recordId: id,
    });
    return id;
  },
});

export const deletePassportVisa = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    recordId: v.id("employeePassportsVisas"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const existing = await ctx.db.get(args.recordId);
    if (!existing || existing.workspaceId !== args.workspaceId) {
      throw new ConvexError("Record not found");
    }
    await ctx.db.delete(args.recordId);
    await audit(
      ctx,
      args.workspaceId,
      userId,
      "employee.passport_visa_deleted",
      { recordId: args.recordId },
    );
    return { success: true };
  },
});

// ── Registration Details ─────────────────────────────────────────────────────

export const listRegistrations = query({
  args: { workspaceId: v.id("workspaces"), employeeId: v.id("employees") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    await assertEmployeeInWorkspace(ctx, args.workspaceId, args.employeeId);
    return await ctx.db
      .query("employeeRegistrations")
      .withIndex("by_workspace_employee", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("employeeId", args.employeeId),
      )
      .collect();
  },
});

export const addRegistration = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
    registrationNumber: v.string(),
    issuingAuthority: v.string(),
    validTill: v.optional(v.string()),
    status: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    await assertEmployeeInWorkspace(ctx, args.workspaceId, args.employeeId);

    if (!args.registrationNumber.trim() || !args.issuingAuthority.trim()) {
      throw new ConvexError(
        "Registration Number and Issuing Authority are required",
      );
    }

    const now = Date.now();
    const id = await ctx.db.insert("employeeRegistrations", {
      workspaceId: args.workspaceId,
      employeeId: args.employeeId,
      registrationNumber: args.registrationNumber.trim(),
      issuingAuthority: args.issuingAuthority.trim(),
      validTill: args.validTill?.trim() || undefined,
      status: args.status.trim() || "Active",
      createdAt: now,
      updatedAt: now,
    });
    await audit(ctx, args.workspaceId, userId, "employee.registration_added", {
      employeeId: args.employeeId,
      registrationId: id,
    });
    return id;
  },
});

export const updateRegistration = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    registrationId: v.id("employeeRegistrations"),
    registrationNumber: v.string(),
    issuingAuthority: v.string(),
    validTill: v.optional(v.string()),
    status: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const existing = await ctx.db.get(args.registrationId);
    if (!existing || existing.workspaceId !== args.workspaceId) {
      throw new ConvexError("Registration record not found");
    }

    if (!args.registrationNumber.trim() || !args.issuingAuthority.trim()) {
      throw new ConvexError(
        "Registration Number and Issuing Authority are required",
      );
    }

    await ctx.db.patch(args.registrationId, {
      registrationNumber: args.registrationNumber.trim(),
      issuingAuthority: args.issuingAuthority.trim(),
      validTill: args.validTill?.trim() || undefined,
      status: args.status.trim() || "Active",
      updatedAt: Date.now(),
    });
    await audit(
      ctx,
      args.workspaceId,
      userId,
      "employee.registration_updated",
      {
        employeeId: existing.employeeId,
        registrationId: args.registrationId,
      },
    );
    return { success: true };
  },
});

export const deleteRegistration = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    registrationId: v.id("employeeRegistrations"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const existing = await ctx.db.get(args.registrationId);
    if (!existing || existing.workspaceId !== args.workspaceId) {
      throw new ConvexError("Registration record not found");
    }
    await ctx.db.delete(args.registrationId);
    await audit(
      ctx,
      args.workspaceId,
      userId,
      "employee.registration_deleted",
      { registrationId: args.registrationId },
    );
    return { success: true };
  },
});

export const listPositionHistory = query({
  args: { workspaceId: v.id("workspaces"), employeeId: v.id("employees") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    await assertEmployeeInWorkspace(ctx, args.workspaceId, args.employeeId);
    return await ctx.db
      .query("employeePositionHistory")
      .withIndex("by_workspace_employee", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("employeeId", args.employeeId),
      )
      .collect();
  },
});

export const addPositionHistory = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
    category: v.string(),
    value: v.string(),
    effectiveDate: v.string(),
    remarks: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    await assertEmployeeInWorkspace(ctx, args.workspaceId, args.employeeId);

    if (
      !args.category.trim() ||
      !args.value.trim() ||
      !args.effectiveDate.trim()
    ) {
      throw new ConvexError(
        "Category, Value, and Effective Date are required",
      );
    }

    const now = Date.now();
    const id = await ctx.db.insert("employeePositionHistory", {
      workspaceId: args.workspaceId,
      employeeId: args.employeeId,
      category: args.category.trim(),
      value: args.value.trim(),
      effectiveDate: args.effectiveDate.trim(),
      remarks: args.remarks?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    });
    await audit(
      ctx,
      args.workspaceId,
      userId,
      "employee.position_history_added",
      {
        employeeId: args.employeeId,
        positionHistoryId: id,
        category: args.category.trim(),
      },
    );
    return id;
  },
});

export const deletePositionHistory = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    positionHistoryId: v.id("employeePositionHistory"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const existing = await ctx.db.get(args.positionHistoryId);
    if (!existing || existing.workspaceId !== args.workspaceId) {
      throw new ConvexError("Position history record not found");
    }
    await ctx.db.delete(args.positionHistoryId);
    await audit(
      ctx,
      args.workspaceId,
      userId,
      "employee.position_history_deleted",
      { positionHistoryId: args.positionHistoryId },
    );
    return { success: true };
  },
});

export const listPreviousEmployment = query({
  args: { workspaceId: v.id("workspaces"), employeeId: v.id("employees") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    await assertEmployeeInWorkspace(ctx, args.workspaceId, args.employeeId);
    return await ctx.db
      .query("employeePreviousEmployment")
      .withIndex("by_workspace_employee", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("employeeId", args.employeeId),
      )
      .collect();
  },
});

export const addPreviousEmployment = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
    companyName: v.string(),
    designation: v.string(),
    fromDate: v.string(),
    toDate: v.string(),
    relevantExperienceYears: v.number(),
    otherExperienceYears: v.number(),
    remarks: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    await assertEmployeeInWorkspace(ctx, args.workspaceId, args.employeeId);

    if (
      !args.companyName.trim() ||
      !args.designation.trim() ||
      !args.fromDate.trim() ||
      !args.toDate.trim()
    ) {
      throw new ConvexError(
        "Company Name, Designation, From Date, and To Date are required",
      );
    }
    if (args.toDate.trim() < args.fromDate.trim()) {
      throw new ConvexError("To Date must be on or after From Date");
    }
    if (args.relevantExperienceYears < 0 || args.otherExperienceYears < 0) {
      throw new ConvexError("Experience years cannot be negative");
    }

    const now = Date.now();
    const id = await ctx.db.insert("employeePreviousEmployment", {
      workspaceId: args.workspaceId,
      employeeId: args.employeeId,
      companyName: args.companyName.trim(),
      designation: args.designation.trim(),
      fromDate: args.fromDate.trim(),
      toDate: args.toDate.trim(),
      relevantExperienceYears: args.relevantExperienceYears,
      otherExperienceYears: args.otherExperienceYears,
      remarks: args.remarks?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    });
    await audit(
      ctx,
      args.workspaceId,
      userId,
      "employee.previous_employment_added",
      {
        employeeId: args.employeeId,
        previousEmploymentId: id,
      },
    );
    return id;
  },
});

export const deletePreviousEmployment = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    previousEmploymentId: v.id("employeePreviousEmployment"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const existing = await ctx.db.get(args.previousEmploymentId);
    if (!existing || existing.workspaceId !== args.workspaceId) {
      throw new ConvexError("Previous employment record not found");
    }
    await ctx.db.delete(args.previousEmploymentId);
    await audit(
      ctx,
      args.workspaceId,
      userId,
      "employee.previous_employment_deleted",
      { previousEmploymentId: args.previousEmploymentId },
    );
    return { success: true };
  },
});
