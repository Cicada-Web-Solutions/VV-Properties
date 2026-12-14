"use client";

import { useState } from "react";
import {
  CheckCircle2,
  LifeBuoy,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { firebaseRepo } from "@/lib/firebase/repository";
import {
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  type SupportTicket,
  type TicketPriority,
  type TicketStatus,
} from "@/types/database";
import { cn } from "@/lib/utils/format";

const PRIORITY_BADGE: Record<TicketPriority, string> = {
  Low: "bg-slate-100 text-slate-700 border-slate-200",
  Medium: "bg-sky-50 text-sky-700 border-sky-200",
  High: "bg-amber-50 text-amber-800 border-amber-200",
  Urgent: "bg-red-50 text-red-700 border-red-200",
};

const STATUS_BADGE: Record<TicketStatus, string> = {
  Open: "bg-amber-50 text-amber-800 border-amber-200",
  "In Progress": "bg-sky-50 text-sky-700 border-sky-200",
  Closed: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

export function AdminTicketsTab({
  tickets,
  adminEmail,
  canDelete,
  onMutated,
}: {
  tickets: SupportTicket[];
  adminEmail: string;
  canDelete: boolean;
  onMutated: () => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TicketPriority>("Medium");
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const inputCls =
    "w-full rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2.5 text-sm text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]";

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    setCreating(true);
    setError(null);
    setStatusMessage(null);
    try {
      const ticketId = await firebaseRepo.saveTicket({
        title,
        description,
        priority,
        created_by_email: adminEmail,
      });
      await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketId,
          title,
          description,
          priority,
          created_by_email: adminEmail,
        }),
      }).catch(() => null);
      setTitle("");
      setDescription("");
      setPriority("Medium");
      setStatusMessage(
        "Ticket raised and developer notification triggered for vibhakarsenth@gmail.com & cicadawebsolutions@gmail.com."
      );
      await onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to raise ticket.");
    } finally {
      setCreating(false);
    }
  };

  const handleUpdateStatus = async (
    ticket: SupportTicket,
    status: TicketStatus,
    notesDraft?: string
  ) => {
    setBusyId(ticket.id);
    setError(null);
    try {
      await firebaseRepo.updateTicket(ticket.id, {
        status,
        developer_notes:
          notesDraft !== undefined ? notesDraft : ticket.developer_notes,
      });
      await onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update ticket.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!canDelete) return;
    if (!confirm("Delete this ticket permanently?")) return;
    setBusyId(id);
    setError(null);
    try {
      await firebaseRepo.deleteTicket(id);
      await onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete ticket.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold flex items-center gap-2.5">
          <LifeBuoy className="h-6 w-6 text-[#0284C7]" />
          <span>Support Tickets</span>
        </h1>
        <p className="text-sm text-[#737373]">
          Raise bug reports or feature requests for the development team to
          review, fix, and mark as closed.
        </p>
      </div>

      {statusMessage && (
        <div className="rounded-xl bg-[#E0F2FE] border border-[#38BDF8] px-4 py-3 text-sm text-[#090D12]">
          {statusMessage}
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Raise New Ticket */}
      <form
        onSubmit={handleCreate}
        className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4"
      >
        <h2 className="text-base font-semibold text-[#111111]">
          Raise New Developer Ticket
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-[2fr_1fr] gap-4">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
              Ticket Title *
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Update phone number format on mobile banner"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
              Priority
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TicketPriority)}
              className={inputCls}
            >
              {TICKET_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
            Description *
          </label>
          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what needs to be fixed or changed and where it appears..."
            className={inputCls}
          />
        </div>

        <button
          type="submit"
          disabled={creating}
          className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-[#090D12] hover:text-white px-6 py-2.5 text-sm font-medium transition-colors disabled:opacity-50"
        >
          {creating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          <span>Raise Ticket</span>
        </button>
      </form>

      {/* Tickets List */}
      <div className="space-y-4">
        {tickets.map((t) => (
          <TicketRow
            key={`${t.id}-${t.updated_at}`}
            ticket={t}
            busy={busyId === t.id}
            canDelete={canDelete}
            onUpdateStatus={handleUpdateStatus}
            onDelete={handleDelete}
          />
        ))}

        {tickets.length === 0 && (
          <div className="rounded-2xl bg-white border border-[#E2E8F0] p-10 text-center text-sm text-[#737373]">
            No support tickets yet. Raise a ticket above whenever you need the
            developers to review an issue or improvement.
          </div>
        )}
      </div>
    </div>
  );
}

function TicketRow({
  ticket,
  busy,
  canDelete,
  onUpdateStatus,
  onDelete,
}: {
  ticket: SupportTicket;
  busy: boolean;
  canDelete: boolean;
  onUpdateStatus: (
    t: SupportTicket,
    status: TicketStatus,
    notesDraft?: string
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [notes, setNotes] = useState(ticket.developer_notes ?? "");

  return (
    <div className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                PRIORITY_BADGE[ticket.priority]
              )}
            >
              {ticket.priority} Priority
            </span>
            <span
              className={cn(
                "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                STATUS_BADGE[ticket.status]
              )}
            >
              {ticket.status}
            </span>
            <span className="text-xs text-[#737373]">
              Raised by {ticket.created_by_email} ·{" "}
              {new Date(ticket.created_at).toLocaleString("en-IN")}
            </span>
          </div>
          <h3 className="text-base font-semibold text-[#111111]">
            {ticket.title}
          </h3>
          <p className="text-sm text-[#555555] whitespace-pre-line">
            {ticket.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={ticket.status}
            disabled={busy}
            onChange={(e) =>
              void onUpdateStatus(ticket, e.target.value as TicketStatus, notes)
            }
            className="rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3 py-1.5 text-xs font-medium"
          >
            {TICKET_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {ticket.status !== "Closed" && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void onUpdateStatus(ticket, "Closed", notes)}
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 text-white px-3.5 py-1.5 text-xs font-medium hover:bg-emerald-700 disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Mark Closed</span>
            </button>
          )}

          {canDelete && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void onDelete(ticket.id)}
              aria-label={`Delete ticket ${ticket.title}`}
              className="rounded-xl border border-red-200 text-red-600 p-1.5 hover:bg-red-50 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E8F0]">
        <input
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Developer resolution notes..."
          className="flex-1 min-w-[200px] rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2 text-xs text-[#111111]"
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => void onUpdateStatus(ticket, ticket.status, notes)}
          className="rounded-xl bg-[#090D12] text-white px-4 py-2 text-xs font-medium hover:bg-[#0284C7] disabled:opacity-50"
        >
          Save Note
        </button>
      </div>
    </div>
  );
}
