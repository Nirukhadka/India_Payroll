/**
 * Staging-only account provisioning (DEV_SEED=1 required).
 *
 * Provisions exactly two accounts:
 *   admin@indiapaypayroll.com -> role: admin
 *   user@indiapaypayroll.com  -> role: member
 *
 * Workspace: "IndiaPay Staging Workspace"
 * No owner or third account is created.
 */

"use node";

import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { requireDevSeed } from "./devGuard";
import { Scrypt } from "lucia";
import { v } from "convex/values";

function validatePassword(label: string, password: string): void {
  if (
    password.length < 8 ||
    !/[a-z]/.test(password) ||
    !/[A-Z]/.test(password) ||
    !/\d/.test(password)
  ) {
    throw new Error(
      `${label} does not meet password requirements: must be at least 8 characters and include upper, lower, and a number.`
    );
  }
}

export const provisionStagingAccounts = internalAction({
  args: {
    adminPassword: v.string(),
    userPassword: v.string(),
  },
  handler: async (
    ctx,
    { adminPassword, userPassword }
  ): Promise<{
    adminCreated: boolean;
    userCreated: boolean;
    workspaceId: string;
    workspaceName: string;
    message: string;
  }> => {
    requireDevSeed();

    validatePassword("Admin password", adminPassword);
    validatePassword("User password", userPassword);

    const scrypt = new Scrypt();
    const adminHash = await scrypt.hash(adminPassword);
    const userHash = await scrypt.hash(userPassword);

    return await ctx.runMutation(
      internal.stagingAccountsMutation.provisionStagingAccountsMutation,
      {
        adminHash,
        userHash,
      }
    );
  },
});
