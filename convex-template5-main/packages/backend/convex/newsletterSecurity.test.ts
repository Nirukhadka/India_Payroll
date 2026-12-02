import { convexTest } from "convex-test";
import { expect, test, describe, mock } from "bun:test";
import schema from "./schema";
import { api } from "./_generated/api";

const modules: Record<string, () => Promise<any>> = {
  "./web.ts": () => import("./web"),
  "./rateLimit.ts": () => import("./rateLimit"),
  "./_generated/api.js": () => import("./_generated/api.js"),
  "./_generated/server.js": () => import("./_generated/server.js"),
};

describe("Newsletter Endpoint Hardening (web.ts)", () => {
  test("rejects invalid email, empty email, overly long email, unknown group, and missing consent before calling Loops", async () => {
    const t = convexTest(schema, modules);
    const fetchSpy = mock(async () => new Response(JSON.stringify({ success: true }), { status: 200 }));
    const originalFetch = globalThis.fetch;
    globalThis.fetch = fetchSpy as any;

    try {
      await expect(
        t.action(api.web.subscribe, { email: "", userGroup: "newsletter" }),
      ).rejects.toThrow(/valid email/i);

      await expect(
        t.action(api.web.subscribe, { email: "not-an-email", userGroup: "newsletter" }),
      ).rejects.toThrow(/valid email/i);

      await expect(
        t.action(api.web.subscribe, {
          email: `${"a".repeat(250)}@test.com`,
          userGroup: "newsletter",
        }),
      ).rejects.toThrow(/valid email/i);

      await expect(
        t.action(api.web.subscribe, {
          email: "user@test.com",
          userGroup: "arbitrary-attacker-group",
        }),
      ).rejects.toThrow(/Invalid newsletter group/i);

      await expect(
        t.action(api.web.subscribe, {
          email: "user@test.com",
          userGroup: "newsletter",
          consent: false,
        }),
      ).rejects.toThrow(/consent/i);

      expect(fetchSpy).toHaveBeenCalledTimes(0);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test("enforces distributed rate limiting and forwards normalized valid requests to Loops (mocked)", async () => {
    const t = convexTest(schema, modules);
    const prevFormId = process.env.LOOPS_FORM_ID;
    process.env.LOOPS_FORM_ID = "test-form-id";

    const fetchSpy = mock(
      async () =>
        new Response(JSON.stringify({ success: true }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
    );
    const originalFetch = globalThis.fetch;
    globalThis.fetch = fetchSpy as any;

    try {
      // 3 allowed requests within window
      for (let i = 0; i < 3; i++) {
        const res = await t.action(api.web.subscribe, {
          email: "  ValidUser@Example.COM ",
          userGroup: "newsletter",
          consent: true,
        });
        expect(res.success).toBe(true);
      }

      // 4th request is rate-limited and never reaches Loops
      await expect(
        t.action(api.web.subscribe, {
          email: "validuser@example.com",
          userGroup: "newsletter",
          consent: true,
        }),
      ).rejects.toThrow(/Too many subscription requests/i);

      expect(fetchSpy).toHaveBeenCalledTimes(3);
    } finally {
      globalThis.fetch = originalFetch;
      if (prevFormId === undefined) {
        delete process.env.LOOPS_FORM_ID;
      } else {
        process.env.LOOPS_FORM_ID = prevFormId;
      }
    }
  });
});
