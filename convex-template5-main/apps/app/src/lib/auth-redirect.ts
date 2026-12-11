import { api } from "@v1/backend/convex/_generated/api";
import { ConvexReactClient } from "convex/react";

/**
 * Reads the active workspace ID cookie if present.
 */
function getActiveWorkspaceCookie(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|;\s*)(?:ws|indiapay_active_ws)=([^;]+)/);
  return match && match[1] ? decodeURIComponent(match[1]) : null;
}

/**
 * Resolves the destination URL after successful authentication based on the user's
 * active workspace membership and role.
 *
 * Rules:
 * - Admin / Owner in active workspace -> /admin
 * - Employee / Member in active workspace -> /
 * - Suspended or invalid membership -> /login?unauthorized=1
 * - No workspace -> /onboarding
 */
export function sanitizeCallbackUrl(callbackUrl?: string | null): string | null {
  if (!callbackUrl) return null;
  const trimmed = callbackUrl.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("://")) {
    return null;
  }
  return trimmed;
}

export async function determinePostLoginRedirect(
  convexClient?: ConvexReactClient,
  callbackUrl?: string | null,
): Promise<string> {
  try {
    const preferredWs =
      getActiveWorkspaceCookie() ||
      (typeof window !== "undefined" ? window.localStorage.getItem("ws") : null) ||
      undefined;

    let result = null;

    if (convexClient) {
      result = await convexClient.query(api.orgs.resolveActiveWorkspace, {
        preferredWorkspaceId: preferredWs,
      });
      // Record privacy-conscious login_success event in loginHistory (best-effort)
      if (result?.hasWorkspace && result.status !== "suspended") {
        void convexClient
          .mutation(api.users.recordLoginEvent, {
            workspaceId: result.activeWorkspace?._id,
            eventType: "login_success",
            ipAddress: "web-client",
            userAgent: typeof navigator !== "undefined" ? navigator.userAgent : undefined,
          })
          .catch(() => {});
      }
    }

    if (result) {
      if (!result.hasWorkspace) {
        return "/onboarding";
      }

      if (result.status === "suspended") {
        return "/login?unauthorized=1";
      }

      const safeCallback = sanitizeCallbackUrl(callbackUrl);
      if (result.isAuthorizedAdmin) {
        return safeCallback ?? "/admin";
      }

      if (safeCallback && !safeCallback.startsWith("/admin") && !safeCallback.startsWith("/en/admin")) {
        return safeCallback;
      }

      return "/employee";
    }

    return "/employee";
  } catch (error) {
    console.warn("[AuthRedirect] Error resolving post-login destination, falling back to /employee:", error);
    return "/employee";
  }
}
