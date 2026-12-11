import { ENQUIRY_NOTIFICATION_EMAILS } from "@/types/database";

const EXCLUDED_EMAIL = "cicadawebsolutions@gmail.com";

export function getAllowedEnquiryRecipients(): string[] {
  return ENQUIRY_NOTIFICATION_EMAILS.filter(
    (email) => email.toLowerCase() !== EXCLUDED_EMAIL
  );
}

export async function dispatchEnquiryNotifications(payload: {
  enquiryId: string;
  name: string;
  phone: string;
  email?: string | null;
  property_title?: string | null;
  preferred_location?: string | null;
  budget_range?: string | null;
  message: string;
  source_page?: string | null;
}): Promise<{ emailed: boolean; mobilePush: boolean }> {
  const recipients = getAllowedEnquiryRecipients();
  let emailed = false;
  let mobilePush = false;

  const subject = `New Enquiry: ${payload.name}${
    payload.property_title ? ` — ${payload.property_title}` : ""
  }`;

  const textBody = [
    "New Customer Enquiry Received on V.V Properties",
    `Name: ${payload.name}`,
    `Phone: ${payload.phone}`,
    payload.email ? `Email: ${payload.email}` : null,
    payload.property_title ? `Property: ${payload.property_title}` : null,
    payload.preferred_location
      ? `Preferred Location: ${payload.preferred_location}`
      : null,
    payload.budget_range ? `Budget: ${payload.budget_range}` : null,
    `Message: ${payload.message}`,
    `Source: ${payload.source_page || "/"}`,
    `Reference ID: ${payload.enquiryId}`,
  ]
    .filter(Boolean)
    .join("\n");

  const resendKey = process.env.RESEND_API_KEY?.trim();
  const resendFrom =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "V.V Properties Alerts <onboarding@resend.dev>";

  if (resendKey && recipients.length > 0) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: resendFrom,
          to: recipients,
          subject,
          text: textBody,
        }),
      });
      emailed = res.ok;
    } catch {
      emailed = false;
    }
  }

  const webhookUrl = process.env.ENQUIRY_WEBHOOK_URL?.trim();
  if (webhookUrl && recipients.length > 0) {
    try {
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: recipients,
          excluded: [EXCLUDED_EMAIL],
          subject,
          text: textBody,
          enquiry: payload,
        }),
      });
      if (res.ok) emailed = true;
    } catch {
      // Optional webhook failure should never break enquiry submission
    }
  }

  const ntfyTopic = process.env.NTFY_TOPIC?.trim();
  if (ntfyTopic) {
    try {
      const res = await fetch(
        `https://ntfy.sh/${encodeURIComponent(ntfyTopic)}`,
        {
          method: "POST",
          headers: {
            Title: subject,
            Priority: "high",
            Tags: "house,telephone_receiver",
          },
          body: `${payload.name} (${payload.phone})${
            payload.property_title ? ` • ${payload.property_title}` : ""
          }\n${payload.message}`,
        }
      );
      mobilePush = res.ok;
    } catch {
      mobilePush = false;
    }
  }

  return { emailed, mobilePush };
}
