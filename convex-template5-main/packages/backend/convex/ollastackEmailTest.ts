import { action } from "./_generated/server";

export const runOllastackEmailPoc = action({
  args: {},
  handler: async () => {
    const apiKey = process.env.OLLASTACK_API_KEY;
    const mailboxId = process.env.OLLASTACK_MAILBOX_ID;
    if (!apiKey) {
      return { ok: false, error: "OLLASTACK_API_KEY is not set in Convex env" };
    }

    const headers = {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    };

    // 1. List mailboxes
    const listResp = await fetch("https://ollastack.com/api/mail/mailboxes", {
      headers,
    });
    const listText = await listResp.text();

    // 2. Send a plain-text email if mailboxId is available
    let sendStatus = 0;
    let sendBody = "";
    if (mailboxId) {
      const sendResp = await fetch(
        `https://ollastack.com/api/mail/mailboxes/${mailboxId}/send`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            to: ["synth.alpha@example.test"],
            subject: "IndiaPay OllaStack POC Plain-Text Test",
            text: "This is a plain-text POC test email from IndiaPay.",
          }),
        },
      );
      sendStatus = sendResp.status;
      sendBody = await sendResp.text();
    }

    return {
      ok: true,
      listStatus: listResp.status,
      listBody: listText.slice(0, 400),
      mailboxIdPresent: Boolean(mailboxId),
      sendStatus,
      sendBody: sendBody.slice(0, 400),
    };
  },
});
