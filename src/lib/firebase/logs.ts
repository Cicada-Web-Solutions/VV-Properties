import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";
import { getFirebaseServices, isFirebaseConfigured } from "./config";

const LOGS_COL = "activity_logs";
const LOCAL_LOGS_KEY = "vv_admin_text_logs_24h_v1";
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export interface TextLogEntry {
  id?: string;
  timestampMs: number;
  textLine: string;
  action: string;
  actor: string;
}

function readLocalLogs(): TextLogEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_LOGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as TextLogEntry[];
    if (!Array.isArray(parsed)) return [];
    const cutoff = Date.now() - ONE_DAY_MS;
    const recent = parsed.filter((entry) => entry.timestampMs >= cutoff);
    if (recent.length !== parsed.length) {
      window.localStorage.setItem(LOCAL_LOGS_KEY, JSON.stringify(recent));
    }
    return recent;
  } catch {
    return [];
  }
}

function writeLocalLogs(entries: TextLogEntry[]): void {
  if (typeof window === "undefined") return;
  try {
    const cutoff = Date.now() - ONE_DAY_MS;
    const recent = entries.filter((entry) => entry.timestampMs >= cutoff);
    window.localStorage.setItem(LOCAL_LOGS_KEY, JSON.stringify(recent));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function formatLogLine(
  timestampMs: number,
  action: string,
  details: string,
  actor: string
): string {
  const iso = new Date(timestampMs).toISOString();
  const safeDetails = details.replace(/\r?\n/g, " ").trim();
  return `[${iso}] [${actor}] ${action} - ${safeDetails}`;
}

export function downloadTextFile(
  filename: string,
  content: string,
  mimeType = "text/plain;charset=utf-8"
): void {
  if (typeof window === "undefined") return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export const adminLogs = {
  async append(
    action: string,
    details: string,
    actorOverride?: string
  ): Promise<void> {
    const now = Date.now();
    const { auth, db } = getFirebaseServices();
    const actor =
      actorOverride ||
      auth?.currentUser?.email ||
      (isFirebaseConfigured ? "SYSTEM" : "Preview Admin");

    const textLine = formatLogLine(now, action, details, actor);

    // Only use localStorage logs when Firebase is NOT configured (local dev preview)
    if (!isFirebaseConfigured) {
      const local = readLocalLogs();
      local.unshift({
        id: `local-${now}-${Math.random().toString(36).slice(2, 7)}`,
        timestampMs: now,
        textLine,
        action,
        actor,
      });
      writeLocalLogs(local);
      return;
    }

    if (!db) return;

    try {
      await addDoc(collection(db, LOGS_COL), {
        timestampMs: now,
        textLine: textLine.slice(0, 580),
        action,
        actor,
        details: details.slice(0, 400),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      // Never block primary user/admin workflows if audit log write is rejected
      console.warn("[adminLogs] Failed to persist log entry to Firestore:", err);
    }
  },

  async fetchLast24Hours(): Promise<{
    lines: string[];
    rawText: string;
    count: number;
    permissionDenied: boolean;
  }> {
    const cutoff = Date.now() - ONE_DAY_MS;
    let permissionDenied = false;

    if (!isFirebaseConfigured) {
      const localEntries = readLocalLogs()
        .filter((e) => e.timestampMs >= cutoff)
        .sort((a, b) => b.timestampMs - a.timestampMs);
      const lines = localEntries.map((e) => e.textLine);
      return {
        lines,
        rawText: lines.join("\n"),
        count: lines.length,
        permissionDenied: false,
      };
    }

    // Authoritative Firestore source in live mode — never merge stale localStorage logs
    const entries: TextLogEntry[] = [];
    const { db } = getFirebaseServices();
    if (db) {
      try {
        const snap = await getDocs(
          query(collection(db, LOGS_COL), orderBy("timestampMs", "desc"))
        ).catch(() => getDocs(collection(db, LOGS_COL)));

        const staleDocIds: string[] = [];

        snap.docs.forEach((d) => {
          const data = d.data();
          const ts = Number(data.timestampMs ?? 0);
          if (ts > 0 && ts < cutoff) {
            staleDocIds.push(d.id);
            return;
          }
          const line =
            typeof data.textLine === "string"
              ? data.textLine
              : formatLogLine(
                  ts || Date.now(),
                  String(data.action || "EVENT"),
                  String(data.details || ""),
                  String(data.actor || "ADMIN")
                );
          entries.push({
            id: d.id,
            timestampMs: ts || Date.now(),
            textLine: line,
            action: String(data.action || "EVENT"),
            actor: String(data.actor || "ADMIN"),
          });
        });

        if (staleDocIds.length > 0) {
          await Promise.all(
            staleDocIds.map((id) =>
              deleteDoc(doc(db, LOGS_COL, id)).catch(() => null)
            )
          );
        }
      } catch (err: unknown) {
        const code =
          typeof err === "object" && err !== null && "code" in err
            ? String((err as { code?: unknown }).code)
            : "";
        if (code.includes("permission-denied")) {
          permissionDenied = true;
        }
      }
    }

    const seen = new Set<string>();
    const uniqueRecent = entries
      .filter((entry) => entry.timestampMs >= cutoff)
      .sort((a, b) => b.timestampMs - a.timestampMs)
      .filter((entry) => {
        if (seen.has(entry.textLine)) return false;
        seen.add(entry.textLine);
        return true;
      });

    const lines = uniqueRecent.map((e) => e.textLine);
    return {
      lines,
      rawText: lines.join("\n"),
      count: lines.length,
      permissionDenied,
    };
  },

  async clearAll(): Promise<void> {
    writeLocalLogs([]);
    if (!isFirebaseConfigured) return;

    const { db } = getFirebaseServices();
    if (!db) return;

    const snap = await getDocs(collection(db, LOGS_COL));
    await Promise.all(snap.docs.map((d) => deleteDoc(doc(db, LOGS_COL, d.id))));
  },
};
