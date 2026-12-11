import { describe, expect, it } from "vitest";
import { determinePostLoginRedirect, sanitizeCallbackUrl } from "./auth-redirect";

describe("Post-OTP Login Redirect", () => {
  it("rejects external or protocol-relative callback URLs", () => {
    expect(sanitizeCallbackUrl("https://evil.com/phish")).toBeNull();
    expect(sanitizeCallbackUrl("//evil.com/phish")).toBeNull();
    expect(sanitizeCallbackUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeCallbackUrl("/en/admin/payroll")).toBe("/en/admin/payroll");
  });

  it("redirects admins directly to /admin and never to /", async () => {
    const mockConvex = {
      query: async () => ({
        hasWorkspace: true,
        status: "active",
        isAuthorizedAdmin: true,
        activeWorkspace: { _id: "ws_1" },
      }),
      mutation: async () => {},
    } as any;

    const dest = await determinePostLoginRedirect(mockConvex);
    expect(dest).toBe("/admin");
  });

  it("redirects employees directly to /employee and blocks /admin callbackUrl", async () => {
    const mockConvex = {
      query: async () => ({
        hasWorkspace: true,
        status: "active",
        isAuthorizedAdmin: false,
        activeWorkspace: { _id: "ws_1" },
      }),
      mutation: async () => {},
    } as any;

    expect(await determinePostLoginRedirect(mockConvex)).toBe("/employee");
    expect(await determinePostLoginRedirect(mockConvex, "/en/admin")).toBe("/employee");
    expect(await determinePostLoginRedirect(mockConvex, "/salary/payslip")).toBe("/salary/payslip");
  });

  it("redirects suspended users to /login?unauthorized=1 and no-workspace users to /onboarding", async () => {
    const suspendedConvex = {
      query: async () => ({ hasWorkspace: true, status: "suspended", isAuthorizedAdmin: false }),
      mutation: async () => {},
    } as any;
    expect(await determinePostLoginRedirect(suspendedConvex)).toBe("/login?unauthorized=1");

    const noWsConvex = {
      query: async () => ({ hasWorkspace: false }),
      mutation: async () => {},
    } as any;
    expect(await determinePostLoginRedirect(noWsConvex)).toBe("/onboarding");
  });
});
