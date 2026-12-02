// @ts-ignore
import { beforeEach, describe, expect, it, mock } from "bun:test";

let mockBehavior: "ok" | "duplicate" | "ratelimit" = "ok";

mock.module("convex/nextjs", () => ({
  fetchMutation: async () => {
    if (mockBehavior === "duplicate") {
      throw new Error("Duplicate submission: we already received your request recently");
    }
    if (mockBehavior === "ratelimit") {
      throw new Error("Rate limit exceeded: please try again later");
    }
    return { success: true, leadId: "lead_mock_123" };
  },
}));

import { POST, __resetIpRateLimitForTest } from "./route";

describe("FUNC-003: /api/leads HTTP integration", () => {
  beforeEach(() => {
    mockBehavior = "ok";
    __resetIpRateLimitForTest();
  });

  it("1. Accepts valid contact submission with 200", async () => {
    const req = new Request("http://localhost:3001/api/leads", {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": "1.2.3.4" },
      body: JSON.stringify({
        source: "contact",
        name: "Priya Sharma",
        email: "priya@company.in",
        message: "Interested in IndiaPay.",
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
  });

  it("2. Rejects invalid inputs and honeypot spam with 400", async () => {
    const req = new Request("http://localhost:3001/api/leads", {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": "1.2.3.5" },
      body: JSON.stringify({
        source: "contact",
        name: "Bot",
        email: "bot@spam.test",
        website: "http://spam.example",
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("3. Maps duplicate submission to 409 and email rate limit to 429", async () => {
    mockBehavior = "duplicate";
    const req1 = new Request("http://localhost:3001/api/leads", {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": "1.2.3.6" },
      body: JSON.stringify({ source: "contact", name: "Ravi", email: "ravi@corp.in", message: "Hello" }),
    });
    expect((await POST(req1)).status).toBe(409);

    mockBehavior = "ratelimit";
    const req2 = new Request("http://localhost:3001/api/leads", {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": "1.2.3.6" },
      body: JSON.stringify({ source: "contact", name: "Ravi", email: "ravi@corp.in", message: "Hello" }),
    });
    expect((await POST(req2)).status).toBe(429);
  });

  it("4. Enforces IP-based rate limiting across different email addresses", async () => {
    for (let i = 0; i < 10; i++) {
      const req = new Request("http://localhost:3001/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json", "cf-connecting-ip": "9.9.9.9" },
        body: JSON.stringify({
          source: "talk_to_us",
          name: `User ${i}`,
          email: `user${i}@corp.in`,
        }),
      });
      expect((await POST(req)).status).toBe(200);
    }

    const blockedReq = new Request("http://localhost:3001/api/leads", {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": "9.9.9.9" },
      body: JSON.stringify({
        source: "talk_to_us",
        name: "User 11",
        email: "user11@corp.in",
      }),
    });
    expect((await POST(blockedReq)).status).toBe(429);
  });
});
