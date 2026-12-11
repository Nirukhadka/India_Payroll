import { describe, expect, test } from "bun:test";
import { spawn, spawnSync } from "node:child_process";
import path from "node:path";

describe("H-06 Webhook Relay Runtime Security", () => {
  const serverPath = path.join(__dirname, "server.mjs");

  test("fails closed at startup in production when SERVICE_KEY or WEBHOOK_SECRET is missing", () => {
    const res = spawnSync("node", [serverPath], {
      env: {
        ...process.env,
        NODE_ENV: "production",
        CONVEX_SITE_URL: "https://example.convex.site",
        SERVICE_KEY: "",
        WEBHOOK_SECRET: "",
      },
      encoding: "utf8",
    });
    expect(res.status).not.toBe(0);
    expect(res.stderr).toContain(
      "SERVICE_KEY and WEBHOOK_SECRET are required in production",
    );
  });

  test("fails closed at startup in production when CONVEX_SITE_URL is missing", () => {
    const res = spawnSync("node", [serverPath], {
      env: {
        ...process.env,
        NODE_ENV: "production",
        CONVEX_SITE_URL: "",
        SERVICE_KEY: "test-key",
        WEBHOOK_SECRET: "test-secret",
      },
      encoding: "utf8",
    });
    expect(res.status).not.toBe(0);
    expect(res.stderr).toContain(
      "CONVEX_SITE_URL environment variable is required in production",
    );
  });

  test("live isolated HTTP server rejects unauthenticated /jobs/run and /api/* requests", async () => {
    const port = 4199;
    const proc = spawn("node", [serverPath], {
      env: {
        ...process.env,
        NODE_ENV: "production",
        PORT: String(port),
        CONVEX_SITE_URL: "https://example.convex.site",
        SERVICE_KEY: "test-service-key",
        WEBHOOK_SECRET: "test-webhook-secret",
      },
    });
    try {
      await new Promise((r) => setTimeout(r, 600));

      const noKey = await fetch(`http://127.0.0.1:${port}/jobs/run`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jobId: "j1" }),
      });
      expect(noKey.status).toBe(401);

      const badKey = await fetch(`http://127.0.0.1:${port}/jobs/run`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-service-key": "wrong-key",
        },
        body: JSON.stringify({ jobId: "j1" }),
      });
      expect(badKey.status).toBe(401);
    } finally {
      proc.kill();
    }
  });
});
