import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules: Record<string, () => Promise<unknown>> = {
  "./marketingLeads.ts": () => import("./marketingLeads"),
  "./schema.ts": () => import("./schema"),
  "./_generated/api.js": () => import("./_generated/api.js"),
  "./_generated/server.js": () => import("./_generated/server.js"),
};

describe("FUNC-003: Marketing Lead Capture (Contact & Talk-to-Us)", () => {
  it("persists valid contact and talk_to_us submissions", async () => {
    const t = convexTest(schema, modules);

    const contactRes = await t.mutation(api.marketingLeads.submitLead, {
      source: "contact",
      name: "Priya Sharma",
      email: "Priya@Company.in",
      subject: "Product Inquiry",
      message: "Interested in IndiaPay for 150 employees.",
    });
    expect(contactRes.success).toBe(true);
    expect(contactRes.leadId).toBeDefined();

    const talkRes = await t.mutation(api.marketingLeads.submitLead, {
      source: "talk_to_us",
      name: "Priya Sharma",
      email: "priya@company.in",
      company: "Acme India",
      headcount: "100-500",
      currentTool: "Spreadsheets",
      message: "Demo next week",
    });
    expect(talkRes.success).toBe(true);

    const saved = await t.run(async (ctx) => ctx.db.query("marketingLeads").collect());
    expect(saved.length).toBe(2);
    expect(saved[0].email).toBe("priya@company.in");
  });

  it("rejects invalid inputs and honeypot spam", async () => {
    const t = convexTest(schema, modules);

    await expect(
      t.mutation(api.marketingLeads.submitLead, {
        source: "contact",
        name: "A",
        email: "valid@test.com",
        message: "Hello there",
      }),
    ).rejects.toThrow(/Name must be/);

    await expect(
      t.mutation(api.marketingLeads.submitLead, {
        source: "contact",
        name: "Valid Name",
        email: "not-an-email",
        message: "Hello there",
      }),
    ).rejects.toThrow(/valid email/);

    await expect(
      t.mutation(api.marketingLeads.submitLead, {
        source: "contact",
        name: "Valid Name",
        email: "valid@test.com",
        message: "Hi",
      }),
    ).rejects.toThrow(/at least 5 characters/);

    await expect(
      t.mutation(api.marketingLeads.submitLead, {
        source: "contact",
        name: "Bot",
        email: "bot@spam.test",
        message: "Buy now!",
        honeypot: "http://spam.example",
      }),
    ).rejects.toThrow(/Invalid submission/);
  });

  it("rejects duplicate submissions within 5 minutes and enforces rate limit", async () => {
    const t = convexTest(schema, modules);

    await t.mutation(api.marketingLeads.submitLead, {
      source: "contact",
      name: "Ravi",
      email: "ravi@corp.in",
      message: "First inquiry message",
    });

    await expect(
      t.mutation(api.marketingLeads.submitLead, {
        source: "contact",
        name: "Ravi",
        email: "ravi@corp.in",
        message: "Duplicate inquiry message",
      }),
    ).rejects.toThrow(/Duplicate submission/);

    // Seed 5 submissions in last 10 minutes (>6 min ago so not duplicate, but hits rate limit)
    const sixMinAgo = Date.now() - 360_000;
    await t.run(async (ctx) => {
      for (let i = 0; i < 4; i++) {
        await ctx.db.insert("marketingLeads", {
          source: "talk_to_us",
          name: "Ravi",
          email: "ravi@corp.in",
          createdAt: sixMinAgo - i * 1000,
        });
      }
    });

    await expect(
      t.mutation(api.marketingLeads.submitLead, {
        source: "talk_to_us",
        name: "Ravi",
        email: "ravi@corp.in",
        message: "6th request in 10 min",
      }),
    ).rejects.toThrow(/Rate limit exceeded/);
  });
});
