import { Email } from "@convex-dev/auth/providers/Email";
import { internal } from "./_generated/api";

/**
 * Ollastack Agent Mail OTP provider (passwordless).
 * - Generates 6-digit cryptographically random OTPs.
 * - Expires after 5 minutes (maxAge: 300 seconds).
 * - Reads OLLASTACK_API_TOKEN and OLLASTACK_MAILBOX_ID from server-side env vars.
 * - Falls back to internal.email.sendEmail when Ollastack env vars are unset.
 */
export async function generateSixDigitOtp(): Promise<string> {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => (b % 10).toString()).join("");
}

export const OllastackOTP = Email({
  id: "resend-otp",
  maxAge: 60 * 5, // 5 minutes
  generateVerificationToken: generateSixDigitOtp,
  async sendVerificationRequest(
    { identifier: email, token }: { identifier: string; token: string },
    ctx?: { runAction: (ref: unknown, args: unknown) => Promise<unknown> },
  ) {
    const apiToken = process.env.OLLASTACK_API_TOKEN;
    const mailboxId = process.env.OLLASTACK_MAILBOX_ID;

    if (!apiToken || !mailboxId) {
      throw new Error(
        "Ollastack OTP delivery is not configured: missing OLLASTACK_API_TOKEN or OLLASTACK_MAILBOX_ID.",
      );
    }

    const baseUrl =
      process.env.OLLASTACK_API_URL || "https://login.ollastack.com";
    const res = await fetch(
      `${baseUrl}/api/mailboxes/${encodeURIComponent(mailboxId)}/send`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          to: email,
          subject: "Your IndiaPay verification code",
          text: `Your IndiaPay OTP is ${token}. It expires in 5 minutes.`,
        }),
      },
    );

    if (!res.ok) {
      throw new Error(`Ollastack Mail delivery failed (HTTP ${res.status})`);
    }
  },
});
