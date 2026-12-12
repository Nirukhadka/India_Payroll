import { NextResponse } from "next/server";
import { fetchMutation } from "convex/nextjs";
import { api } from "@v1/backend/convex/_generated/api";

const IP_WINDOW_MS = 10 * 60 * 1000;
const IP_MAX_REQUESTS = 10;
const ipBuckets = new Map<string, number[]>();

function getClientIp(req: Request): string {
  const cfIp = req.headers.get("cf-connecting-ip");
  if (cfIp) return cfIp.trim();
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

function isIpRateLimited(ip: string, now: number = Date.now()): boolean {
  const recent = (ipBuckets.get(ip) ?? []).filter((ts) => now - ts < IP_WINDOW_MS);
  if (recent.length >= IP_MAX_REQUESTS) {
    ipBuckets.set(ip, recent);
    return true;
  }
  recent.push(now);
  ipBuckets.set(ip, recent);
  return false;
}

export function __resetIpRateLimitForTest() {
  ipBuckets.clear();
}

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    if (isIpRateLimited(ip)) {
      return NextResponse.json(
        { error: "Too many requests from this IP. Please try again later." },
        { status: 429 },
      );
    }

    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
    }

    const source = body.source === "talk_to_us" ? "talk_to_us" : body.source === "contact" ? "contact" : null;
    if (!source) {
      return NextResponse.json({ error: "Invalid form source" }, { status: 400 });
    }

    const honeypot = typeof body.website === "string" ? body.website : "";
    if (honeypot.trim().length > 0) {
      return NextResponse.json({ error: "Invalid submission" }, { status: 400 });
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const message = typeof body.message === "string" ? body.message.trim() : typeof body.notes === "string" ? body.notes.trim() : "";

    if (name.length < 2) {
      return NextResponse.json({ error: "Please enter your full name" }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address" }, { status: 400 });
    }

    const result = await fetchMutation((api as any).marketingLeads.submitLead, {
      source,
      name,
      email,
      company: typeof body.company === "string" ? body.company : undefined,
      subject: typeof body.subject === "string" ? body.subject : undefined,
      headcount: typeof body.headcount === "string" ? body.headcount : undefined,
      currentTool: typeof body.currentTool === "string" ? body.currentTool : undefined,
      message: message || undefined,
      honeypot: honeypot || undefined,
    });

    return NextResponse.json({ success: true, leadId: result.leadId }, { status: 200 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to submit request";
    if (msg.includes("Duplicate submission")) {
      return NextResponse.json({ error: "We already received your request recently." }, { status: 409 });
    }
    if (msg.includes("Rate limit exceeded")) {
      return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
    }
    if (msg.includes("Name must be") || msg.includes("valid email") || msg.includes("Message must be")) {
      return NextResponse.json({ error: msg }, { status: 400 });
    }
    console.error("[/api/leads] Unexpected error:", err);
    return NextResponse.json({ error: "Unable to process your request right now. Please try again." }, { status: 500 });
  }
}
