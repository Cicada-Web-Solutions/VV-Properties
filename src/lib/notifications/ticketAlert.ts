export const TICKET_DEVELOPER_EMAILS = [
  "vibhakarsenth@gmail.com",
  "cicadawebsolutions@gmail.com",
] as const;

export async function dispatchTicketDeveloperEmails(payload: {
  ticketId?: string;
  title: string;
  description: string;
  priority: string;
  createdByEmail: string;
  attachments?: Array<{ name: string; url: string; sizeBytes?: number }>;
}): Promise<{ emailed: boolean }> {
  let emailed = false;

  const subject = `[VV Properties Ticket · ${payload.priority}] ${payload.title}`;
  const attachmentLines =
    payload.attachments && payload.attachments.length > 0
      ? [
          "",
          `Attachments (${payload.attachments.length}):`,
          ...payload.attachments.map(
            (att) =>
              `- ${att.name}${
                att.sizeBytes ? ` (${Math.max(1, Math.round(att.sizeBytes / 1024))} KB)` : ""
              }: ${att.url}`
          ),
        ]
      : [];

  const textBody = [
    "New Support Ticket Raised in V.V Properties Admin Portal",
    `Title: ${payload.title}`,
    `Priority: ${payload.priority}`,
    `Raised By: ${payload.createdByEmail}`,
    payload.ticketId ? `Ticket ID: ${payload.ticketId}` : null,
    "",
    "Description:",
    payload.description,
    ...attachmentLines,
  ]
    .filter((line) => line !== null)
    .join("\n");

  const resendKey = process.env.RESEND_API_KEY?.trim();
  const resendFrom =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "V.V Properties Tickets <onboarding@resend.dev>";

  if (resendKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [...TICKET_DEVELOPER_EMAILS],
          subject,
          text: textBody,
        }),
      });
      emailed = res.ok;
    } catch {
      emailed = false;
    }
  }

  const webhookUrl =
    process.env.TICKET_WEBHOOK_URL?.trim() ||
    process.env.ENQUIRY_WEBHOOK_URL?.trim();
  if (webhookUrl) {
    try {
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "support_ticket",
          to: [...TICKET_DEVELOPER_EMAILS],
          subject,
          text: textBody,
          ticket: payload,
        }),
      });
      if (res.ok) emailed = true;
    } catch {
      // Never block ticket submission
    }
  }

  return { emailed };
}
