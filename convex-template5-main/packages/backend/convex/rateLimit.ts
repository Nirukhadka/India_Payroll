import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { internalMutation, mutation } from "./_generated/server";

export const AI_ASSISTANT_RATE_LIMIT_WINDOW_MS = 60_000;
export const AI_ASSISTANT_RATE_LIMIT_MAX = 20;

/**
 * Distributed, user-scoped rate limiter backed by Convex's serializable database.
 * Derives the rate-limit key strictly from the verified authenticated userId so
 * spoofed client IP headers cannot bypass per-user quotas across isolates.
 */
export const consumeAiAssistantRateLimit = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new ConvexError("Unauthenticated");
    }

    const key = `ai_assistant:user:${userId}`;
    const now = Date.now();
    const existing = await ctx.db
      .query("rateLimits")
      .withIndex("by_key", (q) => q.eq("key", key))
      .first();

    if (!existing || now >= existing.resetAt) {
      const resetAt = now + AI_ASSISTANT_RATE_LIMIT_WINDOW_MS;
      if (existing) {
        await ctx.db.patch(existing._id, { count: 1, resetAt });
      } else {
        await ctx.db.insert("rateLimits", { key, count: 1, resetAt });
      }
      return {
        allowed: true,
        remaining: AI_ASSISTANT_RATE_LIMIT_MAX - 1,
        resetAt,
      };
    }

    if (existing.count >= AI_ASSISTANT_RATE_LIMIT_MAX) {
      return {
        allowed: false,
        remaining: 0,
        resetAt: existing.resetAt,
      };
    }

    const nextCount = existing.count + 1;
    await ctx.db.patch(existing._id, { count: nextCount });
    return {
      allowed: true,
      remaining: AI_ASSISTANT_RATE_LIMIT_MAX - nextCount,
      resetAt: existing.resetAt,
    };
  },
});

export const NEWSLETTER_EMAIL_WINDOW_MS = 15 * 60_000;
export const NEWSLETTER_EMAIL_MAX = 3;

export const consumeNewsletterRateLimit = internalMutation({
  args: {
    email: v.string(),
  },
  handler: async (ctx, args) => {
    const key = `newsletter:email:${args.email}`;
    const now = Date.now();
    const existing = await ctx.db
      .query("rateLimits")
      .withIndex("by_key", (q) => q.eq("key", key))
      .first();

    if (!existing || now >= existing.resetAt) {
      const resetAt = now + NEWSLETTER_EMAIL_WINDOW_MS;
      if (existing) {
        await ctx.db.patch(existing._id, { count: 1, resetAt });
      } else {
        await ctx.db.insert("rateLimits", { key, count: 1, resetAt });
      }
      return {
        allowed: true,
        remaining: NEWSLETTER_EMAIL_MAX - 1,
        resetAt,
      };
    }

    if (existing.count >= NEWSLETTER_EMAIL_MAX) {
      return {
        allowed: false,
        remaining: 0,
        resetAt: existing.resetAt,
      };
    }

    const nextCount = existing.count + 1;
    await ctx.db.patch(existing._id, { count: nextCount });
    return {
      allowed: true,
      remaining: NEWSLETTER_EMAIL_MAX - nextCount,
      resetAt: existing.resetAt,
    };
  },
});
