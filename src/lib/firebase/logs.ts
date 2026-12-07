import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { getFirebaseServices, isFirebaseConfigured } from "./config";

const LOGS_COL = "activity_logs";
const ADMIN_AUDIT_FALLBACK_COL = "site_visits";
const AUDIT_KIND = "admin_audit_log_7d";
const LOCAL_LOGS_KEY = "vv_admin_text_logs_7d_v1";
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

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
    const cutoff = Date.now() - SEVEN_DAYS_MS;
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
    const cutoff = Date.now() - SEVEN_DAYS_MS;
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

    const local = readLocalLogs();
    local.unshift({
      id: `local-${now}-${Math.random().toString(36).slice(2, 7)}`,
      timestampMs: now,
      textLine,
      action,
      actor,
    });
    writeLocalLogs(local);

    if (!isFirebaseConfigured || !db) return;

    const payload = {
      timestampMs: now,
      textLine: textLine.slice(0, 580),
      action,
      actor,
      details: details.slice(0, 400),
      createdAt: serverTimestamp(),
    };

    try {
      await addDoc(collection(db, LOGS_COL), payload);
      return;
    } catch {
      // Fall through to admin-only site_visits collection if activity_logs rules
      // have not been published yet in Firebase Console.
    }

    if (auth?.currentUser) {
      try {
        await addDoc(collection(db, ADMIN_AUDIT_FALLBACK_COL), {
          ...payload,
          kind: AUDIT_KIND,
          uid: auth.currentUser.uid,
        });
      } catch (err) {
        console.warn("[adminLogs] Failed to persist log entry to Firestore:", err);
      }
    }
  },

  async fetchLast7Days(): Promise<{
    lines: string[];
    rawText: string;
    count: number;
    permissionDenied: boolean;
  }> {
    const cutoff = Date.now() - SEVEN_DAYS_MS;
    let permissionDenied = false;
    const entries: TextLogEntry[] = [...readLocalLogs()];

    if (!isFirebaseConfigured) {
      const localEntries = entries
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

    const { db } = getFirebaseServices();
    if (db) {
      let logsReadOk = false;
      let fallbackReadOk = false;

      const collectFromDocs = (
        docs: Array<{ id: string; data: () => Record<string, unknown> }>,
        targetCol: string
      ) => {
        const staleDocIds: string[] = [];
        docs.forEach((d) => {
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
          void Promise.all(
            staleDocIds.map((id) =>
              deleteDoc(doc(db, targetCol, id)).catch(() => null)
            )
          );
        }
      };

      const [primarySnap, fallbackSnap] = await Promise.all([
        getDocs(query(collection(db, LOGS_COL), orderBy("timestampMs", "desc")))
          .catch(() => getDocs(collection(db, LOGS_COL)))
          .then((snap) => {
            logsReadOk = true;
            return snap;
          })
          .catch((err: unknown) => {
            const code =
              typeof err === "object" && err !== null && "code" in err
                ? String((err as { code?: unknown }).code)
                : "";
            if (code.includes("permission-denied")) permissionDenied = true;
            return null;
          }),
        getDocs(
          query(
            collection(db, ADMIN_AUDIT_FALLBACK_COL),
            where("kind", "==", AUDIT_KIND)
          )
        )
          .then((snap) => {
            fallbackReadOk = true;
            return snap;
          })
          .catch(() => null),
      ]);

      if (primarySnap) collectFromDocs(primarySnap.docs, LOGS_COL);
      if (fallbackSnap) collectFromDocs(fallbackSnap.docs, ADMIN_AUDIT_FALLBACK_COL);
      if (logsReadOk || fallbackReadOk) permissionDenied = false;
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

  async fetchLast24Hours() {
    return this.fetchLast7Days();
  },

  async clearAll(): Promise<void> {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(LOCAL_LOGS_KEY);
    }
    if (!isFirebaseConfigured) return;

    const { db } = getFirebaseServices();
    if (!db) return;

    const [primarySnap, fallbackSnap] = await Promise.all([
      getDocs(collection(db, LOGS_COL)).catch(() => null),
      getDocs(
        query(
          collection(db, ADMIN_AUDIT_FALLBACK_COL),
          where("kind", "==", AUDIT_KIND)
        )
      ).catch(() => null),
    ]);

    const deletions: Promise<void>[] = [];
    if (primarySnap) {
      primarySnap.docs.forEach((d) =>
        deletions.push(deleteDoc(doc(db, LOGS_COL, d.id)).catch(() => {}))
      );
    }
    if (fallbackSnap) {
      fallbackSnap.docs.forEach((d) =>
        deletions.push(
          deleteDoc(doc(db, ADMIN_AUDIT_FALLBACK_COL, d.id)).catch(() => {})
        )
      );
    }
    await Promise.all(deletions);
  },
};
