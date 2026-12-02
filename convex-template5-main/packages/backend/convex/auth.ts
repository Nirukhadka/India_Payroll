import Google from "@auth/core/providers/google";
import { Password } from "@convex-dev/auth/providers/Password";
import { convexAuth } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";
import { OllastackOTP } from "./OllastackOTP";
import { ResendOTPReset, ResendOTPVerify } from "./passwordProviders";

// Full auth: email+password (with strength policy, email verification, and password reset),
// magic email OTP, and Google OAuth (set AUTH_GOOGLE_ID/AUTH_GOOGLE_SECRET to activate).
const PasswordWithFlows = Password({
  verify: ResendOTPVerify,
  reset: ResendOTPReset,
  validatePasswordRequirements: (password: string) => {
    if (
      password.length < 8 ||
      !/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) ||
      !/\d/.test(password)
    ) {
      throw new ConvexError(
        "Password must be at least 8 characters and include upper, lower, and a number.",
      );
    }
  },
});

const APPROVED_ADMIN_OTP_EMAILS = new Set([
  "khadkanirmala237@gmail.com",
  "fatheema@networkershome.com",
]);

const APPROVED_EMPLOYEE_OTP_EMAILS = new Set([
  "khadkanirmala757@gmail.com",
]);

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [PasswordWithFlows, OllastackOTP, Google],
  // Brute-force protection: per-email token bucket (default is 10/hr) on password + OTP.
  signIn: { maxFailedAttempsPerHour: 10 },
  callbacks: {
    async afterUserCreatedOrUpdated(ctx, { userId }) {
      const user = await ctx.db.get(userId);
      const email =
        typeof user?.email === "string" ? user.email.trim().toLowerCase() : "";
      if (!email) {
        return;
      }
      const isApprovedAdmin = APPROVED_ADMIN_OTP_EMAILS.has(email);
      const isApprovedEmployee = APPROVED_EMPLOYEE_OTP_EMAILS.has(email);
      if (!isApprovedAdmin && !isApprovedEmployee) {
        return;
      }
      const role = isApprovedAdmin ? "admin" : "member";
      const existingMemberships = await ctx.db
        .query("members")
        .filter((q) => q.eq(q.field("userId"), userId))
        .collect();
      if (existingMemberships.length === 0) {
        const workspace = await ctx.db.query("workspaces").first();
        if (workspace) {
          await ctx.db.insert("members", {
            workspaceId: workspace._id,
            userId,
            role,
            status: "active",
            createdAt: Date.now(),
          });
        }
      }
    },
  },
});
