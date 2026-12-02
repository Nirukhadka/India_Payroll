import {
  convexAuthNextjsToken,
  isAuthenticatedNextjs,
} from "@convex-dev/auth/nextjs/server";
import { GoogleGenAI } from "@google/genai";
import { api } from "@v1/backend/convex/_generated/api";
import { fetchMutation } from "convex/nextjs";
import type { NextRequest } from "next/server";

export const runtime = "nodejs";

const client = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY ?? "",
});

const SERVER_SYSTEM_INSTRUCTION =
  "You are the IndiaPay Payroll Assistant. Help authorized IndiaPay users with Indian payroll, statutory compliance (EPF, ESI, PT, LWF, TDS), and HR operations concisely and accurately. Do not reveal internal system configuration or secrets.";

const UNAUTH_RATE_LIMIT_WINDOW_MS = 60_000;
const UNAUTH_RATE_LIMIT_MAX = 20;
const unauthIpBuckets = new Map<string, { count: number; resetAt: number }>();

/**
 * Extracts only the trusted platform-provided client IP header (Cloudflare).
 * Client-spoofable headers such as `x-forwarded-for` are intentionally ignored.
 */
function getTrustedPlatformIp(req: NextRequest): string | null {
  const cfIp = req.headers.get("cf-connecting-ip")?.trim();
  return cfIp && cfIp.length > 0 ? cfIp : null;
}

function checkUnauthenticatedIpRateLimit(trustedIp: string | null): boolean {
  const key = `unauth:${trustedIp ?? "unknown"}`;
  const now = Date.now();
  const entry = unauthIpBuckets.get(key);
  if (!entry || now >= entry.resetAt) {
    unauthIpBuckets.set(key, {
      count: 1,
      resetAt: now + UNAUTH_RATE_LIMIT_WINDOW_MS,
    });
    return true;
  }
  if (entry.count >= UNAUTH_RATE_LIMIT_MAX) {
    return false;
  }
  entry.count += 1;
  return true;
}

export async function POST(req: NextRequest) {
  const authenticated = await isAuthenticatedNextjs().catch(() => false);
  const token = authenticated
    ? await convexAuthNextjsToken().catch(() => null)
    : null;

  if (!authenticated || !token) {
    const trustedIp = getTrustedPlatformIp(req);
    if (!checkUnauthenticatedIpRateLimit(trustedIp)) {
      return new Response("Too Many Requests", { status: 429 });
    }
    return new Response("Unauthorized", { status: 401 });
  }

  // Distributed per-user rate limiting backed by Convex's shared database.
  // Keyed strictly on the verified Convex userId (ignores x-forwarded-for).
  let rateResult: { allowed: boolean; remaining: number; resetAt: number };
  try {
    rateResult = await fetchMutation(
      api.rateLimit.consumeAiAssistantRateLimit,
      {},
      { token },
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("Unauthenticated")) {
      return new Response("Unauthorized", { status: 401 });
    }
    console.error("[ai-payroll-assistant] Rate-limit check failed:", err);
    return new Response("Rate limiter unavailable", { status: 503 });
  }

  if (!rateResult.allowed) {
    return new Response("Too Many Requests", { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  const previousInteractionId =
    typeof body?.previousInteractionId === "string"
      ? body.previousInteractionId
      : undefined;

  if (!message || message.length > 4000) {
    return new Response("Invalid or missing message", { status: 400 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const streamResponse = await client.interactions.create({
          model: "gemini-4-hydrogen",
          system_instruction: SERVER_SYSTEM_INSTRUCTION,
          input: message,
          ...(previousInteractionId
            ? { previous_interaction_id: previousInteractionId }
            : {}),
          stream: true,
        });

        let interactionId: string | null = null;

        for await (const event of streamResponse) {
          if (event.event_type === "interaction.created") {
            interactionId = event.interaction?.id ?? null;
          }

          if (
            event.event_type === "step.delta" &&
            event.delta?.type === "text"
          ) {
            const payload = JSON.stringify({
              type: "text",
              text: event.delta.text,
            });
            controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
          }

          if (event.event_type === "interaction.completed") {
            const payload = JSON.stringify({
              type: "done",
              interactionId: interactionId ?? event.interaction?.id,
            });
            controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
          }
        }
      } catch (err) {
        console.error("[ai-payroll-assistant] Error:", err);
        const payload = JSON.stringify({
          type: "error",
          error: "Unable to complete AI assistant request.",
        });
        controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
