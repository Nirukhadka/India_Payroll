// greytHR-parity payroll actions that touch existing tables.
import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation } from "./_generated/server";
import { audit } from "./auditLog";
import { requireRole } from "./orgs";
import { requireActiveSession } from "./sessions";

/** Rejects a pending salary revision (salaryRevisions.status supports "rejected"). */
export const rejectSalaryRevision = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    revisionId: v.id("salaryRevisions"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    const revision = await ctx.db.get(args.revisionId);
    if (!revision || revision.workspaceId !== args.workspaceId) {
      throw new ConvexError("Salary revision not found");
    }
    if (revision.status !== "pending_approval") {
      throw new ConvexError(`Cannot reject revision with status ${revision.status}`);
    }
    await ctx.db.patch(revision._id, { status: "rejected" });
    await audit(ctx, args.workspaceId, userId, "salary_revision.reject", {
      revisionId: revision._id,
      employeeId: revision.employeeId,
    });
  },
});
