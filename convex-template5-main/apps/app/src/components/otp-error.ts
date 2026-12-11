/**
 * Maps OTP sign-in errors to safe, user-facing messages without exposing
 * internal stack traces, tokens, or provider details.
 */
export function classifyOtpSendError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err ?? "");

  if (
    msg.includes("550") ||
    msg.includes("verify a domain") ||
    msg.includes("testing emails")
  ) {
    return "Email sender domain is not verified in Resend. Only testing emails to the account owner are allowed.";
  }

  if (
    !msg ||
    msg.includes("reading 'redirect'") ||
    msg.includes("Cannot read properties of null") ||
    msg.toLowerCase().includes("rate limit")
  ) {
    return "Unable to send code right now. You may have reached the hourly attempt limit — please wait a few minutes and try again.";
  }

  if (
    msg.includes("Ollastack") ||
    msg.includes("HTTP ") ||
    msg.toLowerCase().includes("provider")
  ) {
    return "Email delivery service is temporarily unavailable. Please try again shortly.";
  }

  if (
    msg.includes("Failed to fetch") ||
    msg.includes("NetworkError") ||
    msg.toLowerCase().includes("network")
  ) {
    return "Network error. Please check your connection and try again.";
  }

  return "Unable to send verification code. Please try again.";
}
