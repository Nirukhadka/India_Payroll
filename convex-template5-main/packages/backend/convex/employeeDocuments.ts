import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { audit } from "./auditLog";
import { requireRole } from "./orgs";
import { requireActiveSession } from "./sessions";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_EXTENSIONS = new Set([
  "pdf",
  "xls",
  "xlsx",
  "doc",
  "docx",
  "txt",
  "ppt",
  "pptx",
  "gif",
  "jpg",
  "jpeg",
  "png",
]);

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "image/gif",
  "image/jpeg",
  "image/png",
  "application/octet-stream",
]);

export const generateDocumentUploadUrl = mutation({
  args: { workspaceId: v.id("workspaces") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    return await ctx.storage.generateUploadUrl();
  },
});

export const listEmployeeDocuments = query({
  args: { workspaceId: v.id("workspaces"), employeeId: v.id("employees") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const emp = await ctx.db.get(args.employeeId);
    if (!emp || emp.workspaceId !== args.workspaceId) {
      throw new ConvexError("Employee not found in this workspace");
    }

    const docs = await ctx.db
      .query("employeeDocuments")
      .withIndex("by_workspace_employee", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("employeeId", args.employeeId),
      )
      .collect();
    return docs.sort((a, b) => b.createdAt - a.createdAt);
  },
});

export const saveEmployeeDocument = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.id("employees"),
    documentName: v.string(),
    category: v.string(),
    description: v.optional(v.string()),
    fileName: v.string(),
    storageId: v.id("_storage"),
    fileSize: v.number(),
    mimeType: v.string(),
    publishedToPortal: v.boolean(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const emp = await ctx.db.get(args.employeeId);
    if (!emp || emp.workspaceId !== args.workspaceId) {
      throw new ConvexError("Employee not found in this workspace");
    }

    const docName = args.documentName.trim();
    const category = args.category.trim();
    const fileName = args.fileName.trim();
    if (!docName || !category || !fileName) {
      throw new ConvexError(
        "Document Name, Category, and File are required",
      );
    }

    const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      throw new ConvexError(
        `Unsupported file extension .${ext}. Allowed: PDF, XLS, XLSX, DOC, DOCX, TXT, PPT, PPTX, GIF, JPG, PNG`,
      );
    }
    if (!ALLOWED_MIME_TYPES.has(args.mimeType)) {
      throw new ConvexError(`Unsupported MIME type: ${args.mimeType}`);
    }
    if (args.fileSize <= 0 || args.fileSize > MAX_FILE_SIZE_BYTES) {
      throw new ConvexError("File size must be between 1 byte and 10 MB");
    }

    const stored = await ctx.db.system.get(args.storageId);
    if (!stored) {
      throw new ConvexError("Uploaded file not found in storage");
    }

    const now = Date.now();
    const id = await ctx.db.insert("employeeDocuments", {
      workspaceId: args.workspaceId,
      employeeId: args.employeeId,
      documentName: docName,
      category,
      description: args.description?.trim() || undefined,
      fileName,
      storageId: args.storageId,
      fileSize: args.fileSize,
      mimeType: args.mimeType,
      publishedToPortal: args.publishedToPortal,
      uploadedBy: userId,
      createdAt: now,
      updatedAt: now,
    });

    await audit(ctx, args.workspaceId, userId, "employee.document_uploaded", {
      employeeId: args.employeeId,
      documentId: id,
      category,
      fileSize: args.fileSize,
    });

    return id;
  },
});

export const getDocumentDownloadUrl = query({
  args: {
    workspaceId: v.id("workspaces"),
    documentId: v.id("employeeDocuments"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const doc = await ctx.db.get(args.documentId);
    if (!doc || doc.workspaceId !== args.workspaceId) {
      throw new ConvexError("Document not found");
    }
    const url = await ctx.storage.getUrl(doc.storageId);
    return { url, fileName: doc.fileName, mimeType: doc.mimeType };
  },
});

export const deleteEmployeeDocument = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    documentId: v.id("employeeDocuments"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const doc = await ctx.db.get(args.documentId);
    if (!doc || doc.workspaceId !== args.workspaceId) {
      throw new ConvexError("Document not found");
    }

    await ctx.storage.delete(doc.storageId);
    await ctx.db.delete(args.documentId);

    await audit(ctx, args.workspaceId, userId, "employee.document_deleted", {
      employeeId: doc.employeeId,
      documentId: args.documentId,
    });

    return { success: true };
  },
});
