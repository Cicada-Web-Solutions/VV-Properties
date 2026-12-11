"use client";

import { useState } from "react";
import { Loader2, RotateCcw, Save, Type } from "lucide-react";
import { DEFAULT_SITE_COPY } from "@/lib/data/demo-data";
import { firebaseRepo } from "@/lib/firebase/repository";
import type { SiteCopy } from "@/types/database";

const COPY_GROUPS: Array<{
  heading: string;
  fields: Array<{
    key: keyof Omit<SiteCopy, "updated_at">;
    label: string;
    multiline?: boolean;
  }>;
}> = [
  {
    heading: "Hero Section",
    fields: [
      { key: "hero_badge", label: "Hero Eyebrow Badge" },
      { key: "hero_title_line1", label: "Hero Headline Line 1" },
      { key: "hero_title_line2", label: "Hero Headline Line 2" },
      { key: "hero_subtitle", label: "Hero Subtext", multiline: true },
      { key: "hero_primary_cta", label: "Primary Button Label" },
      { key: "hero_secondary_cta", label: "Secondary Button Label" },
      { key: "hero_location_pill", label: "Hero Location Label" },
    ],
  },
  {
    heading: "Who We Are & Reels Section",
    fields: [
      { key: "reels_tag", label: "Reels Tag" },
      { key: "reels_title", label: "Reels Title" },
      { key: "reels_subtitle", label: "Reels Subtitle", multiline: true },
      { key: "intro_tag", label: "Intro Tag" },
      { key: "intro_title", label: "Intro Headline", multiline: true },
      { key: "intro_lead", label: "Lead Paragraph", multiline: true },
      { key: "intro_body", label: "Supporting Body Copy", multiline: true },
    ],
  },
  {
    heading: "Services & Featured Projects Headings",
    fields: [
      { key: "services_tag", label: "Services Tag" },
      { key: "services_title", label: "Services Headline", multiline: true },
      { key: "services_subtitle", label: "Services Description", multiline: true },
      { key: "featured_tag", label: "Featured Properties Tag" },
      { key: "featured_title", label: "Featured Properties Headline" },
    ],
  },
  {
    heading: "Why V.V Properties & Categories",
    fields: [
      { key: "why_tag", label: "Why Choose Tag" },
      { key: "why_title", label: "Why Choose Headline" },
      { key: "why_subtitle", label: "Why Choose Description", multiline: true },
      { key: "categories_tag", label: "Categories Tag" },
      { key: "categories_title", label: "Categories Headline" },
      { key: "categories_subtitle", label: "Categories Subtext", multiline: true },
    ],
  },
  {
    heading: "CTA Banner, Contact, Footer & SEO",
    fields: [
      { key: "cta_tag", label: "Bottom CTA Tag" },
      { key: "cta_title", label: "Bottom CTA Headline" },
      { key: "cta_subtitle", label: "Bottom CTA Description", multiline: true },
      { key: "cta_button", label: "Bottom CTA Button Label" },
      { key: "testimonials_tag", label: "Testimonials Tag" },
      { key: "testimonials_title", label: "Testimonials Title" },
      { key: "contact_tag", label: "Contact Section Tag" },
      { key: "contact_title", label: "Contact Headline", multiline: true },
      { key: "contact_subtitle", label: "Contact Description", multiline: true },
      { key: "footer_headline", label: "Footer Headline" },
      { key: "footer_about", label: "Footer Bio Copy", multiline: true },
      { key: "seo_title", label: "Default SEO Title" },
      { key: "seo_description", label: "Default SEO Description", multiline: true },
    ],
  },
];

export function AdminCopyTab({
  siteCopy,
  onSaved,
}: {
  siteCopy: SiteCopy;
  onSaved: (nextCopy: SiteCopy) => void;
}) {
  const [draft, setDraft] = useState<SiteCopy>(siteCopy);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const inputCls =
    "w-full rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2.5 text-sm text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]";

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    setError(null);
    try {
      await firebaseRepo.saveSiteCopy(draft);
      onSaved(draft);
      setStatus(
        "Website copy saved! Live pages have been updated dynamically."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save copy.");
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    if (!confirm("Reset all website copy fields back to recommended defaults?")) {
      return;
    }
    setDraft({ ...DEFAULT_SITE_COPY });
    setStatus("Loaded defaults into editor. Click Save Website Copy to publish.");
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold flex items-center gap-2.5">
            <Type className="h-6 w-6 text-[#0284C7]" />
            <span>Website Copy Manager</span>
          </h1>
          <p className="text-sm text-[#737373]">
            Edit live headings, descriptions, and CTAs pulled dynamically across
            the public website.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-4 py-2.5 text-xs font-medium hover:border-[#38BDF8]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restore Defaults</span>
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-[#090D12] hover:text-white px-6 py-2.5 text-sm font-medium transition-colors disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>Save Website Copy</span>
          </button>
        </div>
      </div>

      {status && (
        <div className="rounded-xl bg-[#E0F2FE] border border-[#38BDF8] px-4 py-3 text-sm text-[#090D12]">
          {status}
        </div>
      )}
      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="space-y-6">
        {COPY_GROUPS.map((group) => (
          <div
            key={group.heading}
            className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4"
          >
            <h2 className="text-base font-semibold text-[#111111] pb-2 border-b border-[#E2E8F0]">
              {group.heading}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {group.fields.map((field) => (
                <div
                  key={field.key}
                  className={field.multiline ? "md:col-span-2" : ""}
                >
                  <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                    {field.label}
                  </label>
                  {field.multiline ? (
                    <textarea
                      rows={2}
                      value={draft[field.key]}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          [field.key]: e.target.value,
                        }))
                      }
                      className={inputCls}
                    />
                  ) : (
                    <input
                      value={draft[field.key]}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          [field.key]: e.target.value,
                        }))
                      }
                      className={inputCls}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </form>
  );
}
