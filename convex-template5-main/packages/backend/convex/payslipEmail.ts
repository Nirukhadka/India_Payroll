import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { action } from "./_generated/server";

export const sendRealPayslipEmails = action({
  args: {
    workspaceId: v.id("workspaces"),
    periodMonth: v.string(),
    periodLabel: v.string(),
    companyName: v.string(),
    recipients: v.array(
      v.object({
        employeeId: v.id("employees"),
        name: v.string(),
        email: v.string(),
        filename: v.string(),
        pdfBase64: v.string(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");

    const apiKey = process.env.RESEND_API_KEY;
    const fromEmail =
      process.env.RESEND_SENDER_EMAIL_AUTH || "onboarding@resend.dev";

    if (!apiKey) {
      throw new ConvexError(
        "Email provider not configured: RESEND_API_KEY is missing in Convex environment variables. Real inbox delivery cannot proceed.",
      );
    }

    const results: {
      employeeId: string;
      email: string;
      status: "accepted_by_provider" | "failed";
      error?: string;
    }[] = [];

    for (const r of args.recipients) {
      if (!r.email || !r.email.includes("@")) {
        results.push({
          employeeId: r.employeeId,
          email: r.email,
          status: "failed",
          error: "Missing or invalid employee email address",
        });
        continue;
      }

      const subject = `Payslip for the month of ${args.periodLabel} — ${args.companyName}`;
      const text = [
        `Dear ${r.name},`,
        "",
        `We are sending your payslip for the month of ${args.periodLabel} as an attachment with this email.`,
        "",
        "Please find the attached payslip for your reference.",
        "",
        "Note: This is an automatically generated email. Please do not reply.",
        "",
        "Regards,",
        "HR / Payroll Team",
        args.companyName,
      ].join("\n");

      const resp = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [r.email],
          subject,
          text,
          attachments: [
            {
              filename: r.filename,
              content: r.pdfBase64,
            },
          ],
        }),
      });

      if (!resp.ok) {
        const errText = await resp.text();
        results.push({
          employeeId: r.employeeId,
          email: r.email,
          status: "failed",
          error: `Provider error (${resp.status}): ${errText}`,
        });
      } else {
        results.push({
          employeeId: r.employeeId,
          email: r.email,
          status: "accepted_by_provider",
        });
      }
    }

    return results;
  },
});
