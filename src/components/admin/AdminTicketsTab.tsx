"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  LifeBuoy,
  Loader2,
  Paperclip,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { firebaseRepo } from "@/lib/firebase/repository";
import {
  cleanupUnusedMediaUrls,
  MAX_TICKET_DOCUMENT_SPARK_BYTES,
  TICKET_FILE_ACCEPT,
  uploadTicketAttachment,
  USE_FIREBASE_STORAGE,
  validateUploadFile,
} from "@/lib/firebase/storage";
import {
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  type SupportTicket,
  type TicketAttachment,
  type TicketPriority,
  type TicketStatus,
} from "@/types/database";
import { cn } from "@/lib/utils/format";

const MAX_TICKET_ATTACHMENTS = 5;

interface DraftAttachmentItem {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  progress: number;
  status: "uploading" | "ready" | "error";
  url?: string;
  error?: string;
}

function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.max(1, Math.round(kb))} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

function getFileExtensionLabel(name: string, mimeType: string): string {
  const ext = name.split(".").pop()?.trim().toUpperCase();
  if (ext && ext.length <= 5) return ext;
  if (mimeType.includes("pdf")) return "PDF";
  if (mimeType.includes("word")) return "DOC";
  if (mimeType.includes("sheet") || mimeType.includes("excel")) return "XLS";
  if (mimeType.includes("csv")) return "CSV";
  if (mimeType.includes("text")) return "TXT";
  return "FILE";
}

function buildAttachmentDownloadHref(url: string): string {
  if (url.startsWith("/api/media/")) {
    return url.includes("?") ? `${url}&download=1` : `${url}?download=1`;
  }
  return url;
}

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
  const [attachments, setAttachments] = useState<DraftAttachmentItem[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const inputCls =
    "w-full rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2.5 text-sm text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]";

  const uploadingCount = attachments.filter(
    (a) => a.status === "uploading"
  ).length;
  const readyAttachments: TicketAttachment[] = attachments
    .filter((a) => a.status === "ready" && Boolean(a.url))
    .map((a) => ({
      id: a.id,
      name: a.name,
      url: a.url as string,
      mimeType: a.mimeType,
      sizeBytes: a.sizeBytes,
    }));

  const handleSelectFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);

    const remainingSlots = MAX_TICKET_ATTACHMENTS - attachments.length;
    if (remainingSlots <= 0) {
      setError(`Maximum ${MAX_TICKET_ATTACHMENTS} attachments allowed per ticket.`);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    const picked = Array.from(fileList).slice(0, remainingSlots);
    if (fileList.length > remainingSlots) {
      setError(
        `Only the first ${remainingSlots} file(s) were added (max ${MAX_TICKET_ATTACHMENTS} attachments per ticket).`
      );
    }

    for (const file of picked) {
      let validated: { kind: "image" | "video" | "document"; mimeType: string };
      try {
        validated = validateUploadFile(file, false, true);
        if (
          validated.kind === "document" &&
          !USE_FIREBASE_STORAGE &&
          file.size > MAX_TICKET_DOCUMENT_SPARK_BYTES
        ) {
          throw new Error(
            `"${file.name}" (${formatFileSize(
              file.size
            )}) exceeds the 650 KB document upload limit on the current plan.`
          );
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : `Invalid file "${file.name}".`
        );
        continue;
      }

      const itemId = `att-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const draftItem: DraftAttachmentItem = {
        id: itemId,
        name: file.name,
        mimeType: validated.mimeType,
        sizeBytes: file.size,
        progress: 5,
        status: "uploading",
      };
      setAttachments((prev) => [...prev, draftItem]);

      try {
        const uploaded = await uploadTicketAttachment(file, (pct) => {
          setAttachments((prev) =>
            prev.map((item) =>
              item.id === itemId ? { ...item, progress: pct } : item
            )
          );
        });
        setAttachments((prev) =>
          prev.map((item) =>
            item.id === itemId
              ? {
                  ...item,
                  status: "ready",
                  progress: 100,
                  url: uploaded.url,
                  mimeType: uploaded.mimeType,
                  sizeBytes: uploaded.sizeBytes,
                }
              : item
          )
        );
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : `Failed to upload "${file.name}".`;
        setAttachments((prev) =>
          prev.map((item) =>
            item.id === itemId
              ? { ...item, status: "error", progress: 0, error: msg }
              : item
          )
        );
        setError(msg);
      }
    }

    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleRemoveDraftAttachment = async (item: DraftAttachmentItem) => {
    setAttachments((prev) => prev.filter((a) => a.id !== item.id));
    if (item.url) {
      void cleanupUnusedMediaUrls([item.url]);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || uploadingCount > 0) return;
    setCreating(true);
    setError(null);
    setStatusMessage(null);
    try {
      const ticketId = await firebaseRepo.saveTicket({
        title,
        description,
        priority,
        created_by_email: adminEmail,
        attachments: readyAttachments,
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
          attachments: readyAttachments,
        }),
      }).catch(() => null);
      setTitle("");
      setDescription("");
      setPriority("Medium");
      setAttachments([]);
      if (fileInputRef.current) fileInputRef.current.value = "";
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

        {/* Optional Attachments */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="block text-xs font-medium uppercase tracking-wider text-[#737373]">
              Attachments (Optional · up to {MAX_TICKET_ATTACHMENTS} files)
            </label>
            <span className="text-[11px] text-[#737373]">
              Images (JPG, PNG, WebP, GIF, SVG) & Docs (PDF, DOC, DOCX, XLS, XLSX, CSV, TXT)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={TICKET_FILE_ACCEPT}
              onChange={(e) => void handleSelectFiles(e.target.files)}
              className="hidden"
              id="ticket-attachment-input"
            />
            <label
              htmlFor="ticket-attachment-input"
              className={cn(
                "inline-flex items-center gap-2 rounded-xl border border-dashed border-[#0284C7]/50 bg-[#F4F7FA] hover:bg-[#E0F2FE]/50 px-4 py-2.5 text-xs font-medium text-[#111111] transition-colors cursor-pointer",
                attachments.length >= MAX_TICKET_ATTACHMENTS &&
                  "opacity-50 pointer-events-none"
              )}
            >
              <Paperclip className="h-3.5 w-3.5 text-[#0284C7]" />
              <span>
                {attachments.length > 0
                  ? `Add Another File (${attachments.length}/${MAX_TICKET_ATTACHMENTS})`
                  : "Attach Screenshot or Document"}
              </span>
            </label>
          </div>

          {attachments.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {attachments.map((att) => {
                const isImage = att.mimeType.startsWith("image/");
                return (
                  <div
                    key={att.id}
                    className={cn(
                      "rounded-xl border p-3 flex items-center gap-3 bg-[#F4F7FA]",
                      att.status === "error"
                        ? "border-red-300 bg-red-50/70"
                        : "border-[#E2E8F0]"
                    )}
                  >
                    <div className="h-10 w-10 rounded-lg bg-white border border-[#E2E8F0] flex items-center justify-center shrink-0 overflow-hidden">
                      {isImage && att.url ? (
                        <Image
                          src={att.url}
                          alt={att.name}
                          width={40}
                          height={40}
                          unoptimized
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-[10px] font-bold text-[#0284C7]">
                          {getFileExtensionLabel(att.name, att.mimeType)}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-medium text-[#111111] truncate">
                          {att.name}
                        </p>
                        <span className="text-[11px] text-[#737373] shrink-0">
                          {formatFileSize(att.sizeBytes)}
                        </span>
                      </div>

                      {att.status === "uploading" && (
                        <div className="space-y-1">
                          <div className="h-1.5 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                            <div
                              className="h-full bg-[#0284C7] transition-all duration-200"
                              style={{ width: `${att.progress}%` }}
                            />
                          </div>
                          <p className="text-[10px] text-[#0284C7] font-medium">
                            Uploading… {att.progress}%
                          </p>
                        </div>
                      )}

                      {att.status === "ready" && (
                        <p className="text-[11px] text-emerald-700 font-medium">
                          Ready to attach
                        </p>
                      )}

                      {att.status === "error" && (
                        <p className="text-[11px] text-red-600 truncate">
                          {att.error || "Upload failed"}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleRemoveDraftAttachment(att)}
                      aria-label={`Remove attachment ${att.name}`}
                      className="rounded-lg p-1.5 text-[#737373] hover:text-red-600 hover:bg-white transition-colors shrink-0"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={creating || uploadingCount > 0}
          className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-[#090D12] hover:text-white px-6 py-2.5 text-sm font-medium transition-colors disabled:opacity-50"
        >
          {creating || uploadingCount > 0 ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          <span>
            {uploadingCount > 0
              ? `Uploading Attachment (${uploadingCount})...`
              : "Raise Ticket"}
          </span>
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

      {ticket.attachments && ticket.attachments.length > 0 && (
        <div className="pt-2 border-t border-[#E2E8F0] space-y-2">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#737373] flex items-center gap-1.5">
            <Paperclip className="h-3.5 w-3.5 text-[#0284C7]" />
            <span>Attachments ({ticket.attachments.length})</span>
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {ticket.attachments.map((att) => {
              const isImage = att.mimeType.startsWith("image/");
              return (
                <div
                  key={att.id || att.url}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] p-2.5 flex items-center gap-2.5"
                >
                  <div className="h-10 w-10 rounded-lg bg-white border border-[#E2E8F0] flex items-center justify-center shrink-0 overflow-hidden">
                    {isImage ? (
                      <Image
                        src={att.url}
                        alt={att.name}
                        width={40}
                        height={40}
                        unoptimized
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <FileText className="h-4 w-4 text-[#0284C7]" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className="text-xs font-medium text-[#111111] truncate"
                      title={att.name}
                    >
                      {att.name}
                    </p>
                    <p className="text-[11px] text-[#737373]">
                      {getFileExtensionLabel(att.name, att.mimeType)} ·{" "}
                      {formatFileSize(att.sizeBytes)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <a
                      href={att.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`View ${att.name}`}
                      aria-label={`View ${att.name}`}
                      className="rounded-lg border border-[#E2E8F0] bg-white p-1.5 text-[#111111] hover:border-[#38BDF8] hover:text-[#0284C7] transition-colors"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    <a
                      href={buildAttachmentDownloadHref(att.url)}
                      download={att.name}
                      title={`Download ${att.name}`}
                      aria-label={`Download ${att.name}`}
                      className="rounded-lg border border-[#E2E8F0] bg-white p-1.5 text-[#111111] hover:border-[#38BDF8] hover:text-[#0284C7] transition-colors"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
