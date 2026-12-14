"use client";

import { useState } from "react";
import { Loader2, RotateCcw, Save, Type } from "lucide-react";
import { DEFAULT_SITE_COPY } from "@/lib/data/demo-data";
import { firebaseRepo } from "@/lib/firebase/repository";
import type { SiteCopy } from "@/types/database";

type CopyPageKey =
  | "home"
  | "global"
  | "about"
  | "services"
  | "properties"
  | "blogs"
  | "contact"
  | "seo";

const PAGE_OPTIONS: Array<{ value: CopyPageKey; label: string }> = [
  { value: "home", label: "Home Page (All Sections & Cards)" },
  { value: "global", label: "Global (Navbar & Footer)" },
  { value: "about", label: "About Us Page" },
  { value: "services", label: "Services Page & All 6 Service Cards" },
  { value: "properties", label: "Our Projects / Properties Page" },
  { value: "blogs", label: "Blogs Page" },
  { value: "contact", label: "Contact Page" },
  { value: "seo", label: "SEO & Search Meta Copy" },
];

type StringCopyKey = Exclude<
  {
    [K in keyof SiteCopy]-?: NonNullable<SiteCopy[K]> extends string ? K : never;
  }[keyof SiteCopy],
  undefined | "updated_at"
>;

function TextField({
  label,
  value,
  onChange,
  multiline = false,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  multiline?: boolean;
}) {
  const cls =
    "w-full rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2.5 text-sm text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]";
  return (
    <div className={multiline ? "md:col-span-2" : ""}>
      <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
        {label}
      </label>
      {multiline ? (
        <textarea
          rows={2}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cls}
        />
      ) : (
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cls}
        />
      )}
    </div>
  );
}

export function AdminCopyTab({
  siteCopy,
  onSaved,
}: {
  siteCopy: SiteCopy;
  onSaved: (nextCopy: SiteCopy) => void;
}) {
  const [selectedPage, setSelectedPage] = useState<CopyPageKey>("home");
  const [draft, setDraft] = useState<SiteCopy>(siteCopy);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const setField = (key: StringCopyKey, val: string) => {
    setDraft((prev) => ({ ...prev, [key]: val }));
  };

  const renderGroup = (
    heading: string,
    fields: Array<{ key: StringCopyKey; label: string; multiline?: boolean }>
  ) => (
    <div
      key={heading}
      className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4"
    >
      <h2 className="text-base font-semibold text-[#111111] pb-2 border-b border-[#E2E8F0]">
        {heading}
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {fields.map((f) => (
          <TextField
            key={f.key}
            label={f.label}
            value={String(draft[f.key] ?? "")}
            multiline={f.multiline}
            onChange={(val) => setField(f.key, val)}
          />
        ))}
      </div>
    </div>
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    setError(null);
    try {
      await firebaseRepo.saveSiteCopy(draft);
      onSaved(draft);
      setStatus(
        "All website copy changes saved! Public pages now pull your updated text live."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save copy.");
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    if (
      !confirm(
        "Reset all website copy fields across every page back to recommended defaults?"
      )
    ) {
      return;
    }
    setDraft({ ...DEFAULT_SITE_COPY });
    setStatus(
      "Loaded defaults into editor. Click Save Website Copy to publish."
    );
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
            Select any page below to edit its headings, body text, service
            cards, buttons, and footer live.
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

      {/* Page Selector Dropdown */}
      <div className="rounded-2xl bg-white border border-[#E2E8F0] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0284C7]">
            Select Page to Edit
          </p>
          <p className="text-xs text-[#737373] mt-0.5">
            Switch between pages freely — all edits are kept until you click Save
            Website Copy.
          </p>
        </div>
        <select
          aria-label="Select page to edit copy"
          value={selectedPage}
          onChange={(e) => setSelectedPage(e.target.value as CopyPageKey)}
          className="min-w-[280px] rounded-xl border border-[#38BDF8] bg-[#F4F7FA] px-4 py-2.5 text-sm font-semibold text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
        >
          {PAGE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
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

      {/* HOME PAGE */}
      {selectedPage === "home" && (
        <div className="space-y-6">
          {renderGroup("Hero Section", [
            { key: "hero_badge", label: "Hero Eyebrow Badge" },
            { key: "hero_title_line1", label: "Hero Headline Line 1" },
            { key: "hero_title_line2", label: "Hero Headline Line 2" },
            { key: "hero_location_pill", label: "Hero Image Pill Label" },
            { key: "hero_subtitle", label: "Hero Subtitle", multiline: true },
            { key: "hero_primary_cta", label: "Primary Button Label" },
            { key: "hero_secondary_cta", label: "Secondary Button Label" },
            { key: "hero_rating_text", label: "Hero Rating Score (e.g. 4.9)" },
            {
              key: "hero_reviews_link_label",
              label: "Hero Google Reviews Link Label",
            },
            {
              key: "hero_watch_tours_label",
              label: "Watch Video Tours Button Label",
            },
          ])}

          {renderGroup("Reels & Video Tours Band", [
            { key: "reels_tag", label: "Reels Tag" },
            { key: "reels_title", label: "Reels Headline" },
            { key: "reels_instagram_cta", label: "Instagram Button Label" },
            { key: "reels_subtitle", label: "Reels Description", multiline: true },
          ])}

          {renderGroup("Who We Are (Intro Section)", [
            { key: "intro_tag", label: "Section Tag" },
            { key: "intro_title", label: "Headline", multiline: true },
            { key: "intro_lead", label: "Lead Paragraph", multiline: true },
            { key: "intro_body", label: "Body Paragraph", multiline: true },
            { key: "intro_focus_label", label: "Card 1 Label" },
            { key: "intro_focus_value", label: "Card 1 Value" },
            { key: "intro_hours_label", label: "Card 2 Label" },
            { key: "intro_hours_value", label: "Card 2 Value" },
            { key: "intro_cta_button", label: "About CTA Button Label" },
          ])}

          {renderGroup("Home Services & Featured Headings", [
            { key: "services_tag", label: "Home Services Tag" },
            { key: "services_title", label: "Home Services Headline", multiline: true },
            { key: "services_all_cta", label: "All Services Button Label" },
            { key: "featured_tag", label: "Featured Section Tag" },
            { key: "featured_title", label: "Featured Section Headline" },
            { key: "featured_view_all_cta", label: "View All CTA Label" },
          ])}

          {renderGroup("Why V.V Properties Section", [
            { key: "why_tag", label: "Why Tag" },
            { key: "why_title", label: "Why Headline" },
            { key: "why_subtitle", label: "Why Subtext", multiline: true },
          ])}

          {/* Editable 4 Pillars */}
          <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#111111] pb-2 border-b border-[#E2E8F0]">
              Why V.V Properties — 4 Pillar Cards
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {draft.why_pillars.map((pillar, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F4F7FA]/50 p-4 space-y-3"
                >
                  <p className="text-xs font-semibold text-[#0284C7]">
                    Pillar 0{idx + 1}
                  </p>
                  <TextField
                    label="Title"
                    value={pillar.title}
                    onChange={(val) =>
                      setDraft((prev) => ({
                        ...prev,
                        why_pillars: prev.why_pillars.map((p, i) =>
                          i === idx ? { ...p, title: val } : p
                        ),
                      }))
                    }
                  />
                  <TextField
                    label="Description"
                    value={pillar.subtitle}
                    onChange={(val) =>
                      setDraft((prev) => ({
                        ...prev,
                        why_pillars: prev.why_pillars.map((p, i) =>
                          i === idx ? { ...p, subtitle: val } : p
                        ),
                      }))
                    }
                  />
                  <TextField
                    label="Footer Detail"
                    value={pillar.detail ?? ""}
                    onChange={(val) =>
                      setDraft((prev) => ({
                        ...prev,
                        why_pillars: prev.why_pillars.map((p, i) =>
                          i === idx ? { ...p, detail: val } : p
                        ),
                      }))
                    }
                  />
                </div>
              ))}
            </div>
          </div>

          {renderGroup("Property Categories Section", [
            { key: "categories_tag", label: "Categories Tag" },
            { key: "categories_title", label: "Categories Headline" },
            { key: "categories_subtitle", label: "Categories Subtitle", multiline: true },
          ])}

          {/* Editable 5 Category Cards */}
          <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#111111] pb-2 border-b border-[#E2E8F0]">
              Property Category Cards (5 Cards)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {draft.category_cards.map((cat, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F4F7FA]/50 p-4 space-y-3"
                >
                  <p className="text-xs font-semibold text-[#0284C7]">
                    Category 0{idx + 1}
                  </p>
                  <TextField
                    label="Category Title"
                    value={cat.title}
                    onChange={(val) =>
                      setDraft((prev) => ({
                        ...prev,
                        category_cards: prev.category_cards.map((c, i) =>
                          i === idx ? { ...c, title: val } : c
                        ),
                      }))
                    }
                  />
                  <TextField
                    label="Category Subtitle"
                    value={cat.subtitle}
                    onChange={(val) =>
                      setDraft((prev) => ({
                        ...prev,
                        category_cards: prev.category_cards.map((c, i) =>
                          i === idx ? { ...c, subtitle: val } : c
                        ),
                      }))
                    }
                  />
                </div>
              ))}
            </div>
          </div>

          {renderGroup("Bottom CTA Banner, Reviews & Contact Band", [
            { key: "cta_tag", label: "Bottom CTA Tag" },
            { key: "cta_title", label: "Bottom CTA Headline" },
            { key: "cta_button", label: "Bottom CTA Button Label" },
            { key: "cta_subtitle", label: "Bottom CTA Description", multiline: true },
            { key: "testimonials_tag", label: "Reviews Section Tag" },
            { key: "testimonials_title", label: "Reviews Section Headline" },
            { key: "testimonials_google_cta", label: "Google Reviews Button Label" },
            { key: "contact_tag", label: "Home Contact Tag" },
            { key: "contact_title", label: "Home Contact Headline", multiline: true },
            { key: "contact_subtitle", label: "Home Contact Subtitle", multiline: true },
          ])}
        </div>
      )}

      {/* GLOBAL NAVBAR & FOOTER */}
      {selectedPage === "global" && (
        <div className="space-y-6">
          {renderGroup("Navigation Bar Labels", [
            { key: "nav_home", label: "Link 1 (Home)" },
            { key: "nav_about", label: "Link 2 (About)" },
            { key: "nav_projects", label: "Link 3 (Our Projects)" },
            { key: "nav_services", label: "Link 4 (Our Services)" },
            { key: "nav_blogs", label: "Link 5 (Blogs)" },
            { key: "nav_enquire_cta", label: "Header Right CTA Button" },
          ])}
          {renderGroup("Footer Headings, Bio & Copyright", [
            { key: "footer_headline", label: "Footer Top Headline" },
            { key: "footer_cta_button", label: "Footer Top CTA Button" },
            { key: "footer_about", label: "Footer Brand Description", multiline: true },
            { key: "footer_pages_heading", label: "Column 1 Heading (Pages)" },
            {
              key: "footer_projects_heading",
              label: "Column 2 Heading (Our Properties)",
            },
            {
              key: "footer_locations_heading",
              label: "Column 3 Heading (Locations)",
            },
            {
              key: "footer_office_heading",
              label: "Column 4 Heading (Office & Hours)",
            },
            { key: "footer_copyright_suffix", label: "Copyright Suffix" },
            { key: "footer_region_label", label: "Bottom Right Region Label" },
          ])}
        </div>
      )}

      {/* ABOUT US PAGE */}
      {selectedPage === "about" && (
        <div className="space-y-6">
          {renderGroup("About Page Hero & Story", [
            { key: "about_tag", label: "Hero Tag" },
            { key: "about_title_line1", label: "Headline Line 1" },
            { key: "about_title_line2", label: "Headline Line 2" },
            { key: "about_subtitle", label: "Hero Subtitle", multiline: true },
            { key: "about_presence_label", label: "Presence Card Eyebrow" },
            { key: "about_presence_heading", label: "Presence Card Title" },
            { key: "about_story_heading", label: "Story Heading", multiline: true },
            { key: "about_story_p1", label: "Story Paragraph 1", multiline: true },
            { key: "about_story_p2", label: "Story Paragraph 2", multiline: true },
            { key: "about_how_tag", label: "Principles Band Tag" },
            { key: "about_how_title", label: "Principles Band Headline" },
          ])}

          <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#111111] pb-2 border-b border-[#E2E8F0]">
              About Page — 4 Guiding Principle Cards
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {draft.about_principles.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F4F7FA]/50 p-4 space-y-3"
                >
                  <p className="text-xs font-semibold text-[#0284C7]">
                    Principle 0{idx + 1}
                  </p>
                  <TextField
                    label="Title"
                    value={item.title}
                    onChange={(val) =>
                      setDraft((prev) => ({
                        ...prev,
                        about_principles: prev.about_principles.map((p, i) =>
                          i === idx ? { ...p, title: val } : p
                        ),
                      }))
                    }
                  />
                  <TextField
                    label="Body Copy"
                    value={item.subtitle}
                    onChange={(val) =>
                      setDraft((prev) => ({
                        ...prev,
                        about_principles: prev.about_principles.map((p, i) =>
                          i === idx ? { ...p, subtitle: val } : p
                        ),
                      }))
                    }
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SERVICES PAGE & ALL 6 CARDS */}
      {selectedPage === "services" && (
        <div className="space-y-6">
          {renderGroup("Services Page Header & Sectors CTA", [
            { key: "services_page_tag", label: "Services Tag" },
            { key: "services_page_title_line1", label: "Headline Line 1" },
            { key: "services_page_title_line2", label: "Headline Line 2" },
            { key: "services_page_subtitle", label: "Page Subtitle", multiline: true },
            { key: "services_sectors_tag", label: "Asset Sectors Tag" },
            { key: "services_sectors_title", label: "Asset Sectors Headline" },
            {
              key: "services_sectors_cta_text",
              label: "Bottom CTA Prompt Text",
              multiline: true,
            },
            {
              key: "services_sectors_cta_button",
              label: "Bottom CTA Button Label",
            },
          ])}

          <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-5">
            <h2 className="text-base font-semibold text-[#111111] pb-2 border-b border-[#E2E8F0]">
              All 6 Service Cards (Used on Home Page, Services Page &amp; Service
              Detail Pages)
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {draft.service_cards.map((svc, idx) => (
                <div
                  key={svc.slug}
                  className="rounded-2xl border border-[#E2E8F0] bg-[#F4F7FA]/50 p-5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#0284C7]">
                      Card {svc.index} ({svc.slug})
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <TextField
                      label="Index Label"
                      value={svc.index}
                      onChange={(val) =>
                        setDraft((prev) => ({
                          ...prev,
                          service_cards: prev.service_cards.map((s, i) =>
                            i === idx ? { ...s, index: val } : s
                          ),
                        }))
                      }
                    />
                    <TextField
                      label="Short Title"
                      value={svc.shortTitle}
                      onChange={(val) =>
                        setDraft((prev) => ({
                          ...prev,
                          service_cards: prev.service_cards.map((s, i) =>
                            i === idx ? { ...s, shortTitle: val } : s
                          ),
                        }))
                      }
                    />
                  </div>
                  <TextField
                    label="Card Title"
                    value={svc.title}
                    onChange={(val) =>
                      setDraft((prev) => ({
                        ...prev,
                        service_cards: prev.service_cards.map((s, i) =>
                          i === idx ? { ...s, title: val } : s
                        ),
                      }))
                    }
                  />
                  <TextField
                    label="Detail Page Tagline"
                    value={svc.tagline}
                    onChange={(val) =>
                      setDraft((prev) => ({
                        ...prev,
                        service_cards: prev.service_cards.map((s, i) =>
                          i === idx ? { ...s, tagline: val } : s
                        ),
                      }))
                    }
                  />
                  <TextField
                    label="Card Summary"
                    value={svc.summary}
                    multiline
                    onChange={(val) =>
                      setDraft((prev) => ({
                        ...prev,
                        service_cards: prev.service_cards.map((s, i) =>
                          i === idx ? { ...s, summary: val } : s
                        ),
                      }))
                    }
                  />
                  <div>
                    <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                      Card Bullet Deliverables (One per line)
                    </label>
                    <textarea
                      rows={4}
                      value={svc.deliverables.join("\n")}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          service_cards: prev.service_cards.map((s, i) =>
                            i === idx
                              ? {
                                  ...s,
                                  deliverables: e.target.value
                                    .split(/\r?\n/)
                                    .map((line) => line.trim())
                                    .filter(Boolean),
                                }
                              : s
                          ),
                        }))
                      }
                      className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-xs text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#111111] pb-2 border-b border-[#E2E8F0]">
              Asset Sectors (5 Cards)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {draft.asset_sectors.map((sec, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F4F7FA]/50 p-4 space-y-3"
                >
                  <TextField
                    label={`Sector 0${idx + 1} Title`}
                    value={sec.title}
                    onChange={(val) =>
                      setDraft((prev) => ({
                        ...prev,
                        asset_sectors: prev.asset_sectors.map((s, i) =>
                          i === idx ? { ...s, title: val } : s
                        ),
                      }))
                    }
                  />
                  <TextField
                    label={`Sector 0${idx + 1} Description`}
                    value={sec.subtitle}
                    onChange={(val) =>
                      setDraft((prev) => ({
                        ...prev,
                        asset_sectors: prev.asset_sectors.map((s, i) =>
                          i === idx ? { ...s, subtitle: val } : s
                        ),
                      }))
                    }
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PROPERTIES PAGE */}
      {selectedPage === "properties" &&
        renderGroup("Our Projects / Properties Page Copy", [
          { key: "properties_tag", label: "Properties Tag" },
          { key: "properties_title_line1", label: "Headline Line 1" },
          { key: "properties_title_line2", label: "Headline Line 2" },
          {
            key: "properties_subtitle",
            label: "Properties Page Subtitle",
            multiline: true,
          },
        ])}

      {/* BLOGS PAGE */}
      {selectedPage === "blogs" &&
        renderGroup("Blogs Journal Page Copy", [
          { key: "blogs_tag", label: "Journal Tag" },
          { key: "blogs_title_line1", label: "Headline Line 1" },
          { key: "blogs_title_line2", label: "Headline Line 2" },
          { key: "blogs_subtitle", label: "Journal Subtitle", multiline: true },
          { key: "blogs_empty_title", label: "Empty State Heading" },
          {
            key: "blogs_empty_subtitle",
            label: "Empty State Description",
            multiline: true,
          },
        ])}

      {/* CONTACT PAGE */}
      {selectedPage === "contact" &&
        renderGroup("Contact Page Header & Form Copy", [
          { key: "contact_page_tag", label: "Contact Page Tag" },
          { key: "contact_page_title_line1", label: "Headline Line 1" },
          { key: "contact_page_title_line2", label: "Headline Line 2" },
          {
            key: "contact_page_subtitle",
            label: "Contact Page Subtitle",
            multiline: true,
          },
          { key: "contact_form_heading", label: "Enquiry Form Heading" },
          {
            key: "contact_form_subtitle",
            label: "Enquiry Form Subheading",
            multiline: true,
          },
        ])}

      {/* SEO */}
      {selectedPage === "seo" &&
        renderGroup("Search Engine Optimization Copy", [
          { key: "seo_title", label: "Default Meta Title" },
          {
            key: "seo_description",
            label: "Default Meta Description",
            multiline: true,
          },
        ])}
    </form>
  );
}
