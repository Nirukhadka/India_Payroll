import { ConvexError, v } from "convex/values";
import { mutation } from "./_generated/server";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Public lead-capture mutation for marketing forms (Contact & Talk-to-Us).
 * Enforces input validation, sanitization, duplicate suppression, and rate limiting.
 */
export const submitLead = mutation({
  args: {
    source: v.union(v.literal("contact"), v.literal("talk_to_us")),
    name: v.string(),
    email: v.string(),
    company: v.optional(v.string()),
    subject: v.optional(v.string()),
    headcount: v.optional(v.string()),
    currentTool: v.optional(v.string()),
    message: v.optional(v.string()),
    honeypot: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    if (args.honeypot && args.honeypot.trim().length > 0) {
      throw new ConvexError("Invalid submission");
    }

    const name = args.name.trim();
    const email = args.email.trim().toLowerCase();
    const message = args.message?.trim() ?? "";

    if (name.length < 2 || name.length > 120) {
      throw new ConvexError("Name must be between 2 and 120 characters");
    }
    if (!EMAIL_REGEX.test(email) || email.length > 254) {
      throw new ConvexError("Please provide a valid email address");
    }
    if (args.source === "contact" && message.length < 5) {
      throw new ConvexError("Message must be at least 5 characters");
    }
    if (message.length > 2000) {
      throw new ConvexError("Message must be 2000 characters or fewer");
    }

    const now = Date.now();

    // Duplicate suppression: same email + source within 5 minutes
    const recentForEmail = await ctx.db
      .query("marketingLeads")
      .withIndex("by_email", (q) => q.eq("email", email))
      .collect();

    const duplicate = recentForEmail.find(
      (l) => l.source === args.source && now - l.createdAt < 300_000,
    );
    if (duplicate) {
      throw new ConvexError(
        "Duplicate submission: we already received your request recently",
      );
    }

    // Rate limit: max 5 submissions per email per 10 minutes
    const recentTenMin = recentForEmail.filter(
      (l) => now - l.createdAt < 600_000,
    );
    if (recentTenMin.length >= 5) {
      throw new ConvexError("Rate limit exceeded: please try again later");
    }

    const leadId = await ctx.db.insert("marketingLeads", {
      source: args.source,
      name,
      email,
      company: args.company?.trim().slice(0, 160) || undefined,
      subject: args.subject?.trim().slice(0, 160) || undefined,
      headcount: args.headcount?.trim().slice(0, 60) || undefined,
      currentTool: args.currentTool?.trim().slice(0, 100) || undefined,
      message: message || undefined,
      createdAt: now,
    });

    return { success: true, leadId };
  },
});
