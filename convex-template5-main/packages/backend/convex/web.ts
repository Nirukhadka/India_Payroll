import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import { action } from "./_generated/server";
import { env } from "./env";

export const ALLOWED_NEWSLETTER_GROUPS = new Set([
  "newsletter",
  "indiapay-waitlist",
  "indiapay-updates",
  "v1",
]);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_EMAIL_LENGTH = 254;

export const subscribe = action({
  args: {
    email: v.string(),
    userGroup: v.string(),
    consent: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    // 1. Explicit consent check (rejects explicit false; SubscribeForm represents explicit opt-in)
    if (args.consent === false) {
      throw new ConvexError("Explicit subscription consent is required");
    }

    // 2. Input validation & normalization
    if (typeof args.email !== "string" || typeof args.userGroup !== "string") {
      throw new ConvexError("Invalid subscription input");
    }
    const normalizedEmail = args.email.trim().toLowerCase();
    if (
      !normalizedEmail ||
      normalizedEmail.length > MAX_EMAIL_LENGTH ||
      !EMAIL_REGEX.test(normalizedEmail)
    ) {
      throw new ConvexError("Please enter a valid email address");
    }

    // 3. Server-side group allowlist
    const normalizedGroup = args.userGroup.trim();
    if (!ALLOWED_NEWSLETTER_GROUPS.has(normalizedGroup)) {
      throw new ConvexError("Invalid newsletter group");
    }

    // 4. Distributed rate limiting (Convex DB-backed)
    const rate = await ctx.runMutation(
      internal.rateLimit.consumeNewsletterRateLimit,
      { email: normalizedEmail },
    );
    if (!rate.allowed) {
      throw new ConvexError(
        "Too many subscription requests. Please try again later.",
      );
    }

    // 5. Provider call with sanitized error handling
    const loopsFormId = env.LOOPS_FORM_ID || process.env.LOOPS_FORM_ID;
    if (!loopsFormId) {
      throw new ConvexError("Newsletter service is currently unavailable");
    }

    try {
      const res = await fetch(
        `https://app.loops.so/api/newsletter-form/${loopsFormId}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: normalizedEmail,
            userGroup: normalizedGroup,
          }),
        },
      );

      if (!res.ok) {
        return {
          success: false,
          message: "Unable to complete subscription at this time.",
        };
      }

      const json = await res.json();
      return json;
    } catch {
      return {
        success: false,
        message: "Unable to complete subscription at this time.",
      };
    }
  },
});
