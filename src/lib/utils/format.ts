import type { Property } from "@/types/database";

export function formatINR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return "Price on Request";
  }
  if (amount >= 10000000) {
    const cr = amount / 10000000;
    return `₹${Number.isInteger(cr) ? cr : cr.toFixed(2).replace(/\.?0+$/, "")} Cr`;
  }
  if (amount >= 100000) {
    const lakh = amount / 100000;
    return `₹${Number.isInteger(lakh) ? lakh : lakh.toFixed(2).replace(/\.?0+$/, "")} Lakhs`;
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatPropertyPrice(property: Pick<Property, "price" | "price_label" | "price_on_request">): string {
  if (property.price_on_request) return "Price on Request";
  if (property.price_label && property.price_label.trim()) return property.price_label.trim();
  if (property.price !== null && property.price !== undefined) return formatINR(property.price);
  return "Price on Request";
}

export function formatArea(value: number | null | undefined, unit = "sq ft"): string | null {
  if (value === null || value === undefined || Number.isNaN(Number(value)) || Number(value) <= 0) {
    return null;
  }
  const formatted = new Intl.NumberFormat("en-IN").format(Number(value));
  return `${formatted} ${unit}`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Extracts an Instagram Reel or Post shortcode cleanly so we can build
 * Instagram's official embed URL (`https://www.instagram.com/reel/<shortcode>/embed/`).
 * Returns null if the URL is not a valid Instagram reel/p/tv link.
 */
export function getInstagramEmbedUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    if (!parsed.hostname.includes("instagram.com")) return null;
    const match = parsed.pathname.match(/\/(reel|reels|p|tv)\/([A-Za-z0-9_-]+)/);
    if (!match) return null;
    const kind = match[1] === "reels" ? "reel" : match[1];
    return `https://www.instagram.com/${kind}/${match[2]}/embed/`;
  } catch {
    return null;
  }
}

export function getYouTubeEmbedUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    let videoId: string | null = null;
    if (host === "youtu.be") {
      videoId = parsed.pathname.slice(1).split("/")[0] || null;
    } else if (host.includes("youtube.com")) {
      if (parsed.pathname.startsWith("/shorts/")) {
        videoId = parsed.pathname.split("/")[2] || null;
      } else if (parsed.pathname.startsWith("/embed/")) {
        videoId = parsed.pathname.split("/")[2] || null;
      } else {
        videoId = parsed.searchParams.get("v");
      }
    }
    if (!videoId || !/^[A-Za-z0-9_-]{6,20}$/.test(videoId)) return null;
    return `https://www.youtube.com/embed/${videoId}`;
  } catch {
    return null;
  }
}

export function buildWhatsAppUrl(phoneNumber: string | null | undefined, message: string): string | null {
  const digits = (phoneNumber || "").replace(/[^\d]/g, "");
  if (!digits) return null;
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function formatShortLocation(location: string | null | undefined): string {
  if (!location) return "";
  return location
    .replace(/,\s*coimbatore\b/gi, "")
    .replace(/,\s*tamil\s*nadu\b/gi, "")
    .replace(/,\s*india\b/gi, "")
    .replace(/,\s*$/, "")
    .trim();
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
