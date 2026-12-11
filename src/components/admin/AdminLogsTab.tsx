"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Download,
  FileText,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { adminLogs, downloadTextFile } from "@/lib/firebase/logs";

export function AdminLogsTab({
  canDelete = true,
  onCleared,
}: {
  canDelete?: boolean;
  onCleared?: () => Promise<void> | void;
}) {
  const [lines, setLines] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminLogs.fetchLast7Days();
      setLines(res.lines);
      setPermissionDenied(res.permissionDenied);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void adminLogs.fetchLast7Days().then((res) => {
      if (!active) return;
      setLines(res.lines);
      setPermissionDenied(res.permissionDenied);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const filteredLines = search.trim()
    ? lines.filter((line) =>
        line.toLowerCase().includes(search.trim().toLowerCase())
      )
    : lines;

  const displayedText = filteredLines.join("\n");

  const handleExport = () => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    const header = [
      "V.V PROPERTIES — ADMIN ACTIVITY LOGS (LAST 7 DAYS)",
      `Exported: ${new Date().toISOString()}`,
      `Total Lines: ${filteredLines.length}`,
      "------------------------------------------------------------------------",
      "",
    ].join("\n");
    downloadTextFile(
      `vv-properties-logs-7d-${dateStamp}.txt`,
      header + displayedText + "\n"
    );
    setStatusMessage("Exported last 7 days logs as .txt file.");
  };

  const handleDeleteAll = async () => {
    if (!confirm("Delete all stored activity logs permanently?")) return;
    setClearing(true);
    setStatusMessage(null);
    try {
      await adminLogs.clearAll();
      setLines([]);
      setStatusMessage("All stored logs have been deleted.");
      if (onCleared) await onCleared();
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Could not clear Firestore logs."
      );
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold">
          Activity Logs (Last 7 Days)
        </h1>
        <p className="text-sm text-[#737373]">
          Plain-text log entries retained automatically for the last 7 days.
        </p>
      </div>

      {permissionDenied && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
          Showing local browser 7-day logs. Ensure{" "}
          <code>admin-portal/backend/firestore.rules</code> is published in
          Firebase Console for shared Firestore <code>activity_logs</code>.
        </div>
      )}

      {statusMessage && (
        <div className="rounded-xl bg-[#E0F2FE] border border-[#38BDF8] px-4 py-3 text-sm text-[#090D12]">
          {statusMessage}
        </div>
      )}

      {/* Controls */}
      <div className="rounded-2xl bg-white border border-[#E2E8F0] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[240px]">
          <div className="relative flex-1 max-w-sm">
            <Search className="h-4 w-4 text-[#737373] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter text logs..."
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
            />
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F7FA] border border-[#E2E8F0] px-3.5 py-1.5 text-xs font-medium text-[#111111]">
            <FileText className="h-3.5 w-3.5 text-[#0284C7]" />
            <span>
              {filteredLines.length}{" "}
              {filteredLines.length === 1 ? "line" : "lines"}
            </span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={loadLogs}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-medium text-[#111111] hover:border-[#38BDF8] transition-colors"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleExport}
            disabled={filteredLines.length === 0}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#38BDF8] text-[#090D12] px-4 py-2 text-xs font-medium hover:bg-[#0284C7] hover:text-white transition-colors disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export (.txt)</span>
          </button>

          {canDelete && (
            <button
              type="button"
              onClick={handleDeleteAll}
              disabled={clearing || lines.length === 0}
              className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-white text-red-600 px-4 py-2 text-xs font-medium hover:bg-red-50 transition-colors disabled:opacity-40"
            >
              {clearing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              <span>Delete Logs</span>
            </button>
          )}
        </div>
      </div>

      {/* Plain Text Viewer */}
      <div className="rounded-2xl bg-[#090D12] text-[#E2E8F0] border border-white/10 overflow-hidden shadow-lg">
        <div className="px-5 py-3 border-b border-white/10 flex items-center justify-between text-xs text-white/60">
          <span className="font-mono">vv-properties-7d.txt</span>
          <span>Plain text format · Last 7 days</span>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-white/60 flex items-center justify-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-[#38BDF8]" />
            <span>Loading logs...</span>
          </div>
        ) : filteredLines.length === 0 ? (
          <div className="p-12 text-center text-sm text-white/50 font-mono">
            No activity logs recorded in the last 7 days.
          </div>
        ) : (
          <pre className="p-5 text-xs sm:text-[13px] leading-relaxed font-mono overflow-x-auto max-h-[65vh] overflow-y-auto whitespace-pre-wrap break-words">
            {displayedText}
          </pre>
        )}
      </div>
    </div>
  );
}
