"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MapPin,
  Play,
  X,
} from "lucide-react";
import { InstagramIcon } from "@/components/ui/BrandIcons";
import { AnimatePresence, motion } from "framer-motion";
import type { Reel } from "@/types/database";
import { getInstagramEmbedUrl } from "@/lib/utils/format";
import { shouldBypassImageOptimizer } from "@/lib/firebase/storage";

interface ReelPlayerModalProps {
  reels: Reel[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}

export function ReelPlayerModal({
  reels,
  activeIndex,
  onClose,
  onChangeIndex,
}: ReelPlayerModalProps) {
  const reel = activeIndex !== null ? reels[activeIndex] : null;

  useEffect(() => {
    if (activeIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") {
        onChangeIndex((activeIndex + 1) % reels.length);
      }
      if (e.key === "ArrowLeft") {
        onChangeIndex((activeIndex - 1 + reels.length) % reels.length);
      }
    };
    window.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [activeIndex, onChangeIndex, onClose, reels.length]);

  const igEmbedUrl = reel ? getInstagramEmbedUrl(reel.instagram_url) : null;
  const hasPlayableVideo = Boolean(reel?.video_url);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {reel && activeIndex !== null && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[120] flex items-center justify-center bg-[#090D12]/90 backdrop-blur-md p-3 sm:p-6"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={reel.title}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[900px] rounded-[28px] bg-[#090D12] border border-white/15 overflow-hidden shadow-[0_30px_90px_rgba(0,0,0,0.65)] grid grid-cols-1 md:grid-cols-[360px_1fr]"
          >
            {/* Close button */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close video modal"
              className="absolute top-4 right-4 z-30 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-[#38BDF8] text-white hover:text-[#090D12] transition-colors"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Left 9:16 Video Frame */}
            <div className="relative aspect-[9/16] max-h-[75vh] md:max-h-[640px] w-full bg-black flex items-center justify-center">
              {hasPlayableVideo ? (
                <video
                  key={reel.video_url}
                  src={reel.video_url!}
                  poster={reel.thumbnail_url}
                  controls
                  autoPlay
                  playsInline
                  className="h-full w-full object-cover"
                />
              ) : igEmbedUrl ? (
                <iframe
                  key={igEmbedUrl}
                  src={igEmbedUrl}
                  title={reel.title}
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full border-0 bg-black"
                />
              ) : (
                <div className="relative h-full w-full">
                  <Image
                    src={reel.thumbnail_url}
                    alt={reel.title}
                    fill
                    unoptimized={shouldBypassImageOptimizer(reel.thumbnail_url)}
                    className="object-cover opacity-80"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#090D12] via-[#090D12]/35 to-transparent flex flex-col items-center justify-center p-6 text-center">
                    <div className="h-14 w-14 rounded-full bg-[#38BDF8] text-[#090D12] flex items-center justify-center mb-3">
                      <Play className="h-6 w-6 fill-current ml-0.5" />
                    </div>
                    <p className="text-sm font-medium text-white">
                      {reel.is_demo
                        ? "Sample Video Tour Preview"
                        : "Video Source Pending"}
                    </p>
                    <p className="mt-1 text-xs text-white/70 max-w-[240px]">
                      Attach an uploaded MP4, hosted video URL, or Instagram
                      Reel link in the Admin Reels Manager to stream here.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Right Metadata & Controls */}
            <div className="flex flex-col justify-between p-6 sm:p-8 text-white">
              <div>
                <div className="flex flex-wrap items-center gap-2 pr-10">
                  <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#38BDF8]/15 border border-[#38BDF8]/40 text-[#38BDF8] text-[11px] font-semibold uppercase tracking-[0.12em]">
                    {reel.category}
                  </span>
                  {reel.source_type === "instagram" && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/10 text-white/90 text-[11px] font-medium">
                      <InstagramIcon className="h-3 w-3 text-[#E1306C]" />
                      <span>Instagram Reel</span>
                    </span>
                  )}
                </div>

                <h3 className="mt-4 text-2xl sm:text-[28px] font-medium leading-[1.2] tracking-[-0.02em]">
                  {reel.title}
                </h3>

                {reel.location && (
                  <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-[#38BDF8]">
                    <MapPin className="h-4 w-4" />
                    <span>{reel.location}</span>
                  </p>
                )}

                {reel.description && (
                  <p className="mt-4 text-[15px] leading-relaxed text-white/75">
                    {reel.description}
                  </p>
                )}

                <div className="mt-6 flex flex-wrap gap-3">
                  <a
                    href={
                      reel.instagram_url ||
                      "https://www.instagram.com/v.v_properties/"
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#833AB4] via-[#E1306C] to-[#F77737] text-white px-5 py-2.5 text-sm font-medium hover:opacity-95 transition-opacity"
                  >
                    <InstagramIcon className="h-4 w-4" />
                    <span>Open on Instagram</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <Link
                    href="/contact"
                    onClick={onClose}
                    className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-[#090D12] hover:text-white px-5 py-2.5 text-sm font-medium transition-colors"
                  >
                    <span>Enquire About This Location</span>
                  </Link>
                </div>
              </div>

              {/* Prev / Next Navigation */}
              <div className="mt-8 pt-5 border-t border-white/15 flex items-center justify-between gap-4">
                <span className="text-xs text-white/55">
                  Video {activeIndex + 1} of {reels.length}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeIndex(
                        (activeIndex - 1 + reels.length) % reels.length
                      )
                    }
                    aria-label="Previous video"
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-white hover:bg-[#38BDF8] hover:border-[#38BDF8] hover:text-[#090D12] transition-colors"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeIndex((activeIndex + 1) % reels.length)
                    }
                    aria-label="Next video"
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-white hover:bg-[#38BDF8] hover:border-[#38BDF8] hover:text-[#090D12] transition-colors"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
