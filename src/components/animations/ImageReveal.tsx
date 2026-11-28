"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { cn } from "@/lib/utils/format";

gsap.registerPlugin(ScrollTrigger);

interface ImageRevealProps {
  children: React.ReactNode;
  className?: string;
  parallax?: boolean;
  immediate?: boolean;
}

export function ImageReveal({
  children,
  className,
  parallax = false,
  immediate = false,
}: ImageRevealProps) {
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const isMobile = window.innerWidth < 768;

    if (prefersReduced) return;

    const media = el.querySelector("img");

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { clipPath: "inset(8% 0% 8% 0% round 28px)", opacity: 0.6 },
        {
          clipPath: "inset(0% 0% 0% 0% round 28px)",
          opacity: 1,
          duration: 1.15,
          ease: "power3.out",
          ...(immediate
            ? {}
            : {
                scrollTrigger: {
                  trigger: el,
                  start: "top 88%",
                  once: true,
                },
              }),
        }
      );

      if (media) {
        gsap.fromTo(
          media,
          { scale: 1.12 },
          {
            scale: 1,
            duration: 1.5,
            ease: "power2.out",
            ...(immediate
              ? {}
              : {
                  scrollTrigger: {
                    trigger: el,
                    start: "top 88%",
                    once: true,
                  },
                }),
          }
        );

        if (parallax && !isMobile) {
          gsap.to(media, {
            yPercent: -6,
            ease: "none",
            scrollTrigger: {
              trigger: el,
              start: "top bottom",
              end: "bottom top",
              scrub: 1.1,
            },
          });
        }
      }
    }, el);

    return () => ctx.revert();
  }, [immediate, parallax]);

  return (
    <div
      ref={wrapRef}
      className={cn("relative overflow-hidden rounded-[28px]", className)}
    >
      {children}
    </div>
  );
}
