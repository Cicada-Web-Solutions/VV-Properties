import { NextResponse } from "next/server";
import { ticketSchema } from "@/lib/validations/schemas";
import {
  dispatchTicketDeveloperEmails,
  TICKET_DEVELOPER_EMAILS,
} from "@/lib/notifications/ticketAlert";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = ticketSchema.safeParse({
      title: body?.title,
      description: body?.description,
      priority: body?.priority,
      attachments: Array.isArray(body?.attachments) ? body.attachments : [],
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid ticket payload." },
        { status: 400 }
      );
    }

    const res = await dispatchTicketDeveloperEmails({
      ticketId: typeof body?.ticketId === "string" ? body.ticketId : undefined,
      title: parsed.data.title,
      description: parsed.data.description,
      priority: parsed.data.priority,
      createdByEmail:
        typeof body?.created_by_email === "string"
          ? body.created_by_email
          : "admin",
      attachments: parsed.data.attachments,
    });

    return NextResponse.json({
      ok: true,
      emailed: res.emailed,
      recipients: [...TICKET_DEVELOPER_EMAILS],
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to dispatch developer ticket email." },
      { status: 400 }
    );
  }
}
