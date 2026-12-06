"use client";

import { useEffect, useState } from "react";
import { BarChart3, Globe, RefreshCw, TrendingUp } from "lucide-react";
import { collection, getDocs } from "firebase/firestore";
import { getFirebaseServices, isFirebaseConfigured } from "@/lib/firebase/config";

interface DailyPoint {
  date: string;
  label: string;
  visits: number;
  gscClicks: number;
  gscImpressions: number;
}

interface GscResponse {
  connected: boolean;
  siteUrl: string;
  days: Array<{ date: string; clicks: number; impressions: number }>;
  totalClicks: number;
  totalImpressions: number;
  message?: string;
}

function buildLast14DateKeys(): string[] {
  const keys: string[] = [];
  const today = new Date();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    keys.push(d.toISOString().slice(0, 10));
  }
  return keys;
}

export function VisitsChartCard({ gscSiteUrl }: { gscSiteUrl?: string }) {
  const [points, setPoints] = useState<DailyPoint[]>([]);
  const [gscConnected, setGscConnected] = useState(false);
  const [gscNote, setGscNote] = useState<string | null>(null);
  const [totalSiteVisits, setTotalSiteVisits] = useState(0);
  const [totalSearchClicks, setTotalSearchClicks] = useState(0);
  const [totalImpressions, setTotalImpressions] = useState(0);
  const [loading, setLoading] = useState(true);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const fetchAnalyticsSnapshot = async (siteUrl?: string) => {
    const keys = buildLast14DateKeys();
    const visitMap = new Map<string, number>();

    if (isFirebaseConfigured) {
      const { db } = getFirebaseServices();
      if (db) {
        try {
          const snap = await getDocs(collection(db, "site_analytics"));
          snap.docs.forEach((d) => {
            const data = d.data();
            const key = String(data.date || d.id);
            visitMap.set(key, Number(data.visits || 0));
          });
        } catch {
          // Ignore if Firestore rules restrict read
        }
      }
    }

    let gscPayload: GscResponse | null = null;
    try {
      const url = siteUrl
        ? `/api/admin/search-console?siteUrl=${encodeURIComponent(siteUrl)}`
        : "/api/admin/search-console";
      const res = await fetch(url);
      if (res.ok) {
        gscPayload = (await res.json()) as GscResponse;
      }
    } catch {
      // Ignore offline errors cleanly
    }

    const gscMap = new Map<string, { clicks: number; impressions: number }>();
    gscPayload?.days?.forEach((row) => {
      gscMap.set(row.date, {
        clicks: Number(row.clicks || 0),
        impressions: Number(row.impressions || 0),
      });
    });

    const merged: DailyPoint[] = keys.map((dateStr) => {
      const g = gscMap.get(dateStr);
      const localVisits = visitMap.get(dateStr) ?? 0;
      const gClicks = g?.clicks ?? 0;
      return {
        date: dateStr,
        label: dateStr.slice(5),
        visits: Math.max(localVisits, gClicks),
        gscClicks: gClicks,
        gscImpressions: g?.impressions ?? 0,
      };
    });

    return {
      points: merged,
      totalSiteVisits: merged.reduce((s, p) => s + p.visits, 0),
      totalSearchClicks: gscPayload?.totalClicks ?? 0,
      totalImpressions: gscPayload?.totalImpressions ?? 0,
      gscConnected: Boolean(gscPayload?.connected),
      gscNote: gscPayload?.connected
        ? `Google Search Console Connected (${gscPayload.siteUrl})`
        : gscPayload?.message ||
          "Tracking live Firestore page visits. Add GOOGLE_SEARCH_CONSOLE_* credentials in .env.local for Search Console clicks.",
    };
  };

  const handleRefresh = () => {
    setLoading(true);
    void fetchAnalyticsSnapshot(gscSiteUrl).then((snap) => {
      setPoints(snap.points);
      setTotalSiteVisits(snap.totalSiteVisits);
      setTotalSearchClicks(snap.totalSearchClicks);
      setTotalImpressions(snap.totalImpressions);
      setGscConnected(snap.gscConnected);
      setGscNote(snap.gscNote);
      setLoading(false);
    });
  };

  useEffect(() => {
    let active = true;
    void fetchAnalyticsSnapshot(gscSiteUrl).then((snap) => {
      if (!active) return;
      setPoints(snap.points);
      setTotalSiteVisits(snap.totalSiteVisits);
      setTotalSearchClicks(snap.totalSearchClicks);
      setTotalImpressions(snap.totalImpressions);
      setGscConnected(snap.gscConnected);
      setGscNote(snap.gscNote);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [gscSiteUrl]);

  const maxVal = Math.max(1, ...points.map((p) => p.visits));

  return (
    <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center shrink-0">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-[#111111]">
                Website Visits &amp; Google Search Console (Last 14 Days)
              </h2>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                  gscConnected
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-[#E0F2FE] text-[#0284C7]"
                }`}
              >
                <Globe className="h-3 w-3" />
                <span>
                  {gscConnected
                    ? "GSC Connected"
                    : "Site Analytics · GSC Ready"}
                </span>
              </span>
            </div>
            {gscNote && (
              <p className="text-xs text-[#737373] mt-0.5">{gscNote}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-wider text-[#737373]">
              14-Day Visits
            </p>
            <p className="text-xl font-semibold text-[#111111] flex items-center justify-end gap-1">
              <TrendingUp className="h-4 w-4 text-[#0284C7]" />
              <span>{totalSiteVisits}</span>
            </p>
          </div>
          {gscConnected && (
            <>
              <div className="text-right">
                <p className="text-[11px] uppercase tracking-wider text-[#737373]">
                  GSC Clicks
                </p>
                <p className="text-xl font-semibold text-[#0284C7]">
                  {totalSearchClicks}
                </p>
              </div>
              <div className="text-right hidden sm:block">
                <p className="text-[11px] uppercase tracking-wider text-[#737373]">
                  Impressions
                </p>
                <p className="text-xl font-semibold text-[#111111]">
                  {totalImpressions}
                </p>
              </div>
            </>
          )}
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E2E8F0] bg-[#F4F7FA] hover:border-[#38BDF8] transition-colors"
            title="Refresh visits graph"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
          </button>
        </div>
      </div>

      {/* Responsive Bar Graph */}
      <div className="pt-2">
        <div className="h-44 flex items-end gap-1.5 sm:gap-2.5 border-b border-[#E2E8F0] pb-2">
          {points.map((pt, idx) => {
            const pct = pt.visits > 0 ? Math.max(8, (pt.visits / maxVal) * 100) : 4;
            const isHovered = hoveredIdx === idx;
            return (
              <div
                key={pt.date}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="flex-1 h-full flex flex-col justify-end items-center group relative cursor-pointer"
              >
                {isHovered && (
                  <div className="absolute -top-9 z-10 rounded-lg bg-[#090D12] text-white px-2.5 py-1 text-[11px] whitespace-nowrap shadow-md">
                    {pt.date}: <strong>{pt.visits}</strong> visits
                    {gscConnected ? ` · ${pt.gscClicks} clicks` : ""}
                  </div>
                )}
                <div
                  className={`w-full max-w-[34px] rounded-t-lg transition-all duration-300 ${
                    pt.visits > 0
                      ? isHovered
                        ? "bg-[#0284C7]"
                        : "bg-[#38BDF8]"
                      : "bg-[#E2E8F0]"
                  }`}
                  style={{ height: `${pct}%` }}
                />
              </div>
            );
          })}
        </div>
        <div className="mt-2 flex items-center justify-between gap-1 text-[10px] sm:text-[11px] text-[#737373]">
          {points.map((pt, idx) => (
            <span
              key={pt.date}
              className={`flex-1 text-center truncate ${
                idx % 2 === 1 ? "hidden sm:inline" : ""
              }`}
            >
              {pt.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
