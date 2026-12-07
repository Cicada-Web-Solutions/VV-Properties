"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils/format";
import { shouldBypassImageOptimizer } from "@/lib/firebase/storage";

interface GalleryImage {
  id: string;
  image_url: string;
  alt_text: string;
}

export function PropertyGallery({
  images,
  title,
}: {
  images: GalleryImage[];
  title: string;
}) {
  const safeImages =
    images.length > 0
      ? images
      : [
          {
            id: "fallback",
            image_url: "/images/villa-duplex.jpg",
            alt_text: title,
          },
        ];

  const [active, setActive] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const safeActive = active < safeImages.length ? active : 0;
  const current = safeImages[safeActive] ?? safeImages[0];

  return (
    <div>
      {/* Main Cover Image */}
      <div className="group relative aspect-[16/10] w-full overflow-hidden rounded-[28px] bg-[#F4F7FA] border border-[#E2E8F0]">
        <Image
          src={current.image_url}
          alt={current.alt_text || title}
          fill
          priority
          unoptimized={shouldBypassImageOptimizer(current.image_url)}
          sizes="(max-width: 1024px) 100vw, 65vw"
          className="object-cover"
        />

        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label="Expand gallery image"
          className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-full bg-[#090D12]/80 backdrop-blur-md text-white px-4 py-2 text-xs font-medium hover:bg-[#38BDF8] hover:text-[#090D12] transition-colors"
        >
          <Expand className="h-3.5 w-3.5" />
          <span>View Fullscreen</span>
        </button>

        {safeImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={() =>
                setActive(
                  (safeActive - 1 + safeImages.length) % safeImages.length
                )
              }
              aria-label="Previous image"
              className="absolute left-4 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#111111] shadow-md hover:bg-[#38BDF8] transition-colors"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setActive((safeActive + 1) % safeImages.length)}
              aria-label="Next image"
              className="absolute right-4 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#111111] shadow-md hover:bg-[#38BDF8] transition-colors"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {/* Thumbnail Strip */}
      {safeImages.length > 1 && (
        <div className="mt-3 grid grid-cols-4 sm:grid-cols-6 gap-3">
          {safeImages.map((img, idx) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setActive(idx)}
              className={cn(
                "relative aspect-[4/3] overflow-hidden rounded-2xl border transition-all",
                idx === safeActive
                  ? "border-[#0284C7] ring-2 ring-[#38BDF8]"
                  : "border-[#E2E8F0] opacity-75 hover:opacity-100"
              )}
            >
              <Image
                src={img.image_url}
                alt={img.alt_text || `${title} view ${idx + 1}`}
                fill
                unoptimized={shouldBypassImageOptimizer(img.image_url)}
                sizes="160px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {/* Fullscreen Lightbox */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {lightboxOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setLightboxOpen(false)}
                className="fixed inset-0 z-[120] bg-[#090D12]/95 backdrop-blur-md flex items-center justify-center p-4"
              >
                <button
                  type="button"
                  onClick={() => setLightboxOpen(false)}
                  aria-label="Close lightbox"
                  className="absolute top-5 right-5 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-[#38BDF8] hover:text-[#090D12]"
                >
                  <X className="h-5 w-5" />
                </button>

                <div
                  onClick={(e) => e.stopPropagation()}
                  className="relative w-full max-w-5xl aspect-[16/10]"
                >
                  <Image
                    src={current.image_url}
                    alt={current.alt_text || title}
                    fill
                    unoptimized={shouldBypassImageOptimizer(current.image_url)}
                    className="object-contain"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
