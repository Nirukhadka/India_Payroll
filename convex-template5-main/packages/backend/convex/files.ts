import { getAuthUserId } from "@convex-dev/auth/server";
import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { action, internalMutation, mutation, query } from "./_generated/server";
import { audit } from "./auditLog";
import { bump } from "./counters";
import { requireMember, requireRole } from "./orgs";

/** Files module — workspace-scoped uploads backed by Convex file storage. */

export const generateUploadUrl = mutation({
  args: { workspaceId: v.id("workspaces") },
  handler: async (ctx, { workspaceId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    await requireMember(ctx, userId, workspaceId);
    return ctx.storage.generateUploadUrl();
  },
});

const ALLOWED_CONTENT_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "text/plain",
  "text/csv",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

function startsWithBytes(bytes: Uint8Array, prefix: number[]): boolean {
  if (bytes.length < prefix.length) return false;
  for (let i = 0; i < prefix.length; i++) {
    if (bytes[i] !== prefix[i]) return false;
  }
  return true;
}

export function parseHexPrefix(hex: string): Uint8Array {
  const clean = hex.trim().replace(/\s+/g, "");
  if (!clean || clean.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(clean)) {
    throw new Error("Invalid file signature hex");
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

/**
 * Validates file content magic bytes against the declared MIME type and rejects
 * executable/script headers (PE/MZ, ELF, Mach-O, shebang).
 */
export function validateFileMagicBytes(
  bytes: Uint8Array,
  contentType: string,
): boolean {
  if (bytes.length === 0) return false;
  // Reject common executable signatures regardless of MIME type
  if (
    startsWithBytes(bytes, [0x4d, 0x5a]) || // MZ (Windows PE/EXE/DLL)
    startsWithBytes(bytes, [0x7f, 0x45, 0x4c, 0x46]) || // ELF
    startsWithBytes(bytes, [0xca, 0xfe, 0xba, 0xbe]) || // Mach-O / Java class
    startsWithBytes(bytes, [0x23, 0x21]) // #! shebang script
  ) {
    return false;
  }

  switch (contentType) {
    case "application/pdf":
      return startsWithBytes(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d]); // %PDF-
    case "image/png":
      return startsWithBytes(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case "image/jpeg":
      return startsWithBytes(bytes, [0xff, 0xd8, 0xff]);
    case "image/webp":
      return (
        bytes.length >= 12 &&
        startsWithBytes(bytes, [0x52, 0x49, 0x46, 0x46]) && // RIFF
        bytes[8] === 0x57 &&
        bytes[9] === 0x45 &&
        bytes[10] === 0x42 &&
        bytes[11] === 0x50 // WEBP
      );
    case "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
      return startsWithBytes(bytes, [0x50, 0x4b, 0x03, 0x04]); // PK\x03\x04 (ZIP)
    case "text/plain":
    case "text/csv":
      // Reject binary NUL bytes in plain text / CSV
      for (let i = 0; i < Math.min(bytes.length, 64); i++) {
        if (bytes[i] === 0x00) return false;
      }
      return true;
    default:
      return false;
  }
}

function validateFileMetadata(args: {
  name: string;
  size: number;
  contentType: string;
}) {
  const cleanName = args.name.trim();
  if (!cleanName || cleanName.length > 255) {
    throw new Error("Invalid file name");
  }
  if (!Number.isFinite(args.size) || args.size <= 0 || args.size > 25 * 1024 * 1024) {
    throw new Error("Invalid file size (must be between 1 byte and 25 MB)");
  }
  const cleanType = args.contentType.split(";")[0]?.trim().toLowerCase() ?? "";
  if (!ALLOWED_CONTENT_TYPES.has(cleanType)) {
    throw new Error("Unsupported or unsafe file content type");
  }
  return { cleanName, cleanType };
}

export const saveFile = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    storageId: v.id("_storage"),
    name: v.string(),
    size: v.number(),
    contentType: v.string(),
    visibility: v.optional(
      v.union(v.literal("private"), v.literal("workspace_policy")),
    ),
    isWorkspacePolicy: v.optional(v.boolean()),
    magicBytesHex: v.optional(v.string()),
  },
  handler: async (ctx, a) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const wantsPolicy =
      a.visibility === "workspace_policy" || a.isWorkspacePolicy === true;
    if (wantsPolicy) {
      await requireRole(ctx, userId, a.workspaceId, ["admin"]);
    } else {
      await requireMember(ctx, userId, a.workspaceId);
    }

    const { cleanName, cleanType } = validateFileMetadata({
      name: a.name,
      size: a.size,
      contentType: a.contentType,
    });

    if (a.magicBytesHex !== undefined) {
      const prefix = parseHexPrefix(a.magicBytesHex);
      if (!validateFileMagicBytes(prefix, cleanType)) {
        throw new Error("File content signature does not match declared file type");
      }
    }

    const existingClaim = await ctx.db
      .query("files")
      .filter((q) => q.eq(q.field("storageId"), a.storageId))
      .first();
    if (existingClaim) {
      throw new Error("Storage object is already claimed");
    }

    const storedMeta = await ctx.db.system.get(a.storageId);
    if (storedMeta && storedMeta.size > 25 * 1024 * 1024) {
      throw new Error("Stored file exceeds 25 MB limit");
    }
    if (
      storedMeta?.contentType &&
      storedMeta.contentType !== "application/octet-stream" &&
      storedMeta.contentType !== cleanType
    ) {
      throw new Error("Stored file content type does not match declared file type");
    }

    const visibility = wantsPolicy ? ("workspace_policy" as const) : ("private" as const);
    const id = await ctx.db.insert("files", {
      workspaceId: a.workspaceId,
      userId,
      name: cleanName,
      storageId: a.storageId,
      size: storedMeta?.size ?? a.size,
      contentType: cleanType,
      visibility,
      isWorkspacePolicy: wantsPolicy,
      createdAt: Date.now(),
    });
    await audit(ctx, a.workspaceId, userId, "file.upload", {
      name: cleanName,
      visibility,
    });
    await bump(ctx, a.workspaceId, "files", 1);
    return id;
  },
});

export const insertValidatedFile = internalMutation({
  args: {
    workspaceId: v.id("workspaces"),
    userId: v.id("users"),
    storageId: v.id("_storage"),
    name: v.string(),
    size: v.number(),
    contentType: v.string(),
    visibility: v.union(v.literal("private"), v.literal("workspace_policy")),
    isWorkspacePolicy: v.boolean(),
  },
  handler: async (ctx, a) => {
    if (a.isWorkspacePolicy || a.visibility === "workspace_policy") {
      await requireRole(ctx, a.userId, a.workspaceId, ["admin"]);
    } else {
      await requireMember(ctx, a.userId, a.workspaceId);
    }
    const id = await ctx.db.insert("files", {
      workspaceId: a.workspaceId,
      userId: a.userId,
      name: a.name,
      storageId: a.storageId,
      size: a.size,
      contentType: a.contentType,
      visibility: a.visibility,
      isWorkspacePolicy: a.isWorkspacePolicy,
      createdAt: Date.now(),
    });
    await audit(ctx, a.workspaceId, a.userId, "file.upload", {
      name: a.name,
      visibility: a.visibility,
    });
    await bump(ctx, a.workspaceId, "files", 1);
    return id;
  },
});

export const saveValidatedFile = action({
  args: {
    workspaceId: v.id("workspaces"),
    storageId: v.id("_storage"),
    name: v.string(),
    size: v.number(),
    contentType: v.string(),
    visibility: v.optional(
      v.union(v.literal("private"), v.literal("workspace_policy")),
    ),
    isWorkspacePolicy: v.optional(v.boolean()),
  },
  handler: async (ctx, a): Promise<Id<"files">> => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const { cleanName, cleanType } = validateFileMetadata({
      name: a.name,
      size: a.size,
      contentType: a.contentType,
    });

    const blob = await ctx.storage.get(a.storageId);
    if (!blob) {
      throw new Error("Uploaded file not found in storage");
    }
    if (blob.size <= 0 || blob.size > 25 * 1024 * 1024) {
      await ctx.storage.delete(a.storageId);
      throw new Error("Invalid stored file size");
    }
    const headerBuf = await blob.slice(0, 64).arrayBuffer();
    const headerBytes = new Uint8Array(headerBuf);
    if (!validateFileMagicBytes(headerBytes, cleanType)) {
      await ctx.storage.delete(a.storageId);
      throw new Error("File signature validation failed for declared content type");
    }

    const wantsPolicy =
      a.visibility === "workspace_policy" || a.isWorkspacePolicy === true;
    const visibility = wantsPolicy ? ("workspace_policy" as const) : ("private" as const);

    return ctx.runMutation(internal.files.insertValidatedFile, {
      workspaceId: a.workspaceId,
      userId,
      storageId: a.storageId,
      name: cleanName,
      size: blob.size,
      contentType: cleanType,
      visibility,
      isWorkspacePolicy: wantsPolicy,
    });
  },
});

export const list = query({
  args: { workspaceId: v.id("workspaces") },
  handler: async (ctx, { workspaceId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const member = await requireMember(ctx, userId, workspaceId);
    const effectiveRole = member.role === "owner" ? "admin" : member.role;
    let rows = await ctx.db
      .query("files")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
      .order("desc")
      .take(100);
    if (effectiveRole !== "admin") {
      rows = rows.filter(
        (f) =>
          f.userId === userId ||
          f.visibility === "workspace_policy" ||
          f.isWorkspacePolicy === true,
      );
    }
    return Promise.all(
      rows.map(async (f) => {
        const isPolicy =
          f.visibility === "workspace_policy" || f.isWorkspacePolicy === true;
        return {
          _id: f._id,
          name: f.name,
          size: f.size,
          contentType: f.contentType,
          visibility: f.visibility ?? (isPolicy ? "workspace_policy" : "private"),
          isWorkspacePolicy: isPolicy,
          createdAt: f.createdAt,
          url: await ctx.storage.getUrl(f.storageId),
        };
      }),
    );
  },
});

export const listPaged = query({
  args: {
    workspaceId: v.id("workspaces"),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, { workspaceId, paginationOpts }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return { page: [], isDone: true, continueCursor: "" };
    const member = await requireMember(ctx, userId, workspaceId);
    const effectiveRole = member.role === "owner" ? "admin" : member.role;
    const res = await ctx.db
      .query("files")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
      .order("desc")
      .paginate(paginationOpts);
    const visiblePage =
      effectiveRole === "admin"
        ? res.page
        : res.page.filter(
            (f) =>
              f.userId === userId ||
              f.visibility === "workspace_policy" ||
              f.isWorkspacePolicy === true,
          );
    return {
      ...res,
      page: await Promise.all(
        visiblePage.map(async (f) => {
          const isPolicy =
            f.visibility === "workspace_policy" || f.isWorkspacePolicy === true;
          return {
            _id: f._id,
            name: f.name,
            size: f.size,
            contentType: f.contentType,
            visibility: f.visibility ?? (isPolicy ? "workspace_policy" : "private"),
            isWorkspacePolicy: isPolicy,
            createdAt: f.createdAt,
            url: await ctx.storage.getUrl(f.storageId),
          };
        }),
      ),
    };
  },
});

export const remove = mutation({
  args: { fileId: v.id("files") },
  handler: async (ctx, { fileId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const f = await ctx.db.get(fileId);
    if (!f) throw new Error("Not found");
    // SECURITY: users may delete their own files; only workspace admins
    // may delete another member's files.
    if (f.userId === userId) {
      await requireMember(ctx, userId, f.workspaceId);
    } else {
      await requireRole(ctx, userId, f.workspaceId, ["admin"]);
    }
    await ctx.storage.delete(f.storageId);
    await ctx.db.delete(fileId);
    await audit(ctx, f.workspaceId, userId, "file.delete", { name: f.name });
    await bump(ctx, f.workspaceId, "files", -1);
  },
});

// ── E-Sign & Document Center Workflow ────────────────────────────────────────

export const requestESignature = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    fileId: v.id("files"),
    signerUserId: v.id("users"),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const file = await ctx.db.get(args.fileId);
    if (!file || file.workspaceId !== args.workspaceId) {
      throw new Error("File not found in this workspace");
    }

    const signer = await ctx.db.get(args.signerUserId);
    if (!signer) throw new Error("Signer user not found");

    const signerMember = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", args.signerUserId).eq("workspaceId", args.workspaceId),
      )
      .unique();
    if (!signerMember || signerMember.status === "suspended") {
      throw new Error("Signer is not an active member of this workspace");
    }

    const actor = await ctx.db.get(userId);
    const actorName = actor?.name || actor?.email || "Admin";
    const now = Date.now();

    const currentAudit = file.auditTrail || [];
    currentAudit.push({
      action: "signature_requested",
      actorId: userId,
      actorName,
      timestamp: now,
      notes: args.notes || `Requested signature from ${signer.name || signer.email}`,
    });

    await ctx.db.patch(args.fileId, {
      eSignStatus: "pending_signature",
      signerUserId: args.signerUserId,
      signerName: signer.name || signer.email || "Signer",
      auditTrail: currentAudit,
    });

    await audit(ctx, args.workspaceId, userId, "document.request_esign", {
      fileId: args.fileId,
      signerUserId: args.signerUserId,
    });

    return { success: true };
  },
});

export const signDocument = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    fileId: v.id("files"),
    signatureMethod: v.optional(v.string()),
    ipAddress: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    await requireMember(ctx, userId, args.workspaceId);

    const file = await ctx.db.get(args.fileId);
    if (!file || file.workspaceId !== args.workspaceId) {
      throw new Error("File not found in this workspace");
    }

    if (file.signerUserId && file.signerUserId !== userId) {
      throw new Error("Forbidden: You are not designated as the signer for this document");
    }

    if (file.eSignStatus === "signed") {
      throw new Error("Document has already been signed");
    }
    if (file.eSignStatus !== "pending_signature") {
      throw new Error("Document does not have a pending signature request");
    }

    const user = await ctx.db.get(userId);
    const userName = user?.name || user?.email || "Signer";
    const now = Date.now();

    // Compute cryptographic verification audit hash
    const enc = new TextEncoder();
    const rawData = `${args.workspaceId}:${args.fileId}:${userId}:${now}`;
    const hashBuf = await crypto.subtle.digest("SHA-256", enc.encode(rawData));
    const auditHash = Array.from(new Uint8Array(hashBuf), (b) => b.toString(16).padStart(2, "0")).join("");

    const currentAudit = file.auditTrail || [];
    currentAudit.push({
      action: "document_signed",
      actorId: userId,
      actorName: userName,
      timestamp: now,
      ipAddress: args.ipAddress,
      notes: "Internal electronic signature captured with immutable audit record",
    });

    await ctx.db.patch(args.fileId, {
      eSignStatus: "signed",
      signerUserId: userId,
      signerName: userName,
      signedAt: now,
      signatureMethod: args.signatureMethod || "INTERNAL_DIGITAL_AUDIT",
      signatureAuditHash: auditHash,
      auditTrail: currentAudit,
    });

    await audit(ctx, args.workspaceId, userId, "document.signed", {
      fileId: args.fileId,
      auditHash,
    });

    return { success: true, auditHash, signedAt: now };
  },
});
