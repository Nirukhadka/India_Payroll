import { NextResponse } from "next/server";
import {
  convexAuthNextjsMiddleware,
  createRouteMatcher,
  isAuthenticatedNextjs,
  nextjsMiddlewareRedirect,
} from "@convex-dev/auth/nextjs/server";
import { createI18nMiddleware } from "next-international/middleware";

const I18nMiddleware = createI18nMiddleware({
  locales: ["en", "fr", "es"],
  defaultLocale: "en",
  urlMappingStrategy: "rewrite",
});

const isSignInPage = createRouteMatcher([
  "/login",
  "/:locale/login",
  "/(.*)/login",
]);

const isPublicMarketingRoute = createRouteMatcher([
  "/",
  "/:locale",
  "/platform",
  "/:locale/platform",
  "/features",
  "/:locale/features",
  "/solutions",
  "/:locale/solutions",
  "/pricing",
  "/:locale/pricing",
  "/about",
  "/:locale/about",
  "/contact",
  "/:locale/contact",
  "/talk-to-us",
  "/:locale/talk-to-us",
]);

function applySecurityHeaders<T extends { headers?: Headers }>(res: T): T {
  if (res?.headers) {
    res.headers.set("X-Content-Type-Options", "nosniff");
    res.headers.set("X-Frame-Options", "SAMEORIGIN");
    res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    res.headers.set(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=()",
    );
  }
  return res;
}

export default convexAuthNextjsMiddleware(async (request, { convexAuth }) => {
  // Pass through Next.js Server Actions (e.g. Convex Auth cookie sync) directly without i18n rewrite
  if (request.headers.has("next-action")) {
    return;
  }

  const isSignIn = isSignInPage(request);
  const isExpired =
    request.nextUrl.searchParams.has("expired") ||
    request.nextUrl.searchParams.has("force");

  // If redirecting to login with expired=1, strip the stale cookies and show the login page
  if (isSignIn && isExpired) {
    const response = I18nMiddleware(request);
    const host = request.headers.get("Host") ?? "";
    const isLocalhost =
      host.includes("localhost") || host.includes("127.0.0.1");
    const prefix = isLocalhost ? "" : "__Host-";
    response.cookies.delete(`${prefix}__convexAuthJWT`);
    response.cookies.delete(`${prefix}__convexAuthRefreshToken`);
    response.cookies.delete(`${prefix}__convexAuthOAuthVerifier`);
    return applySecurityHeaders(response);
  }

  if (request.nextUrl.pathname === "/api/leads") {
    return applySecurityHeaders(NextResponse.next());
  }

  const isAuthenticated = await convexAuth.isAuthenticated();
  if (isSignIn && isAuthenticated) {
    return applySecurityHeaders(nextjsMiddlewareRedirect(request, "/employee"));
  }
  if (!isSignIn && !isPublicMarketingRoute(request) && !isAuthenticated) {
    const redirectResponse = nextjsMiddlewareRedirect(request, "/login");
    redirectResponse.headers.set(
      "Cache-Control",
      "no-store, no-cache, must-revalidate, proxy-revalidate",
    );
    redirectResponse.headers.set("Pragma", "no-cache");
    redirectResponse.headers.set("Expires", "0");
    return applySecurityHeaders(redirectResponse);
  }

  const response = I18nMiddleware(request);
  if (response && !isSignIn) {
    response.headers.set(
      "Cache-Control",
      "no-store, no-cache, must-revalidate, proxy-revalidate",
    );
    response.headers.set("Pragma", "no-cache");
    response.headers.set("Expires", "0");
  }
  return applySecurityHeaders(response);
});

export const config = {
  matcher: [
    "/((?!_next/static|api|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",

    // all routes except static assets
    "/((?!.*\\..*|_next).*)",
    "/",
    "/(api|trpc)(.*)",
  ],
};
