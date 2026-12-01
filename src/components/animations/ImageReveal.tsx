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
    const rect = el.getBoundingClientRect();
    const alreadyVisible = rect.top < window.innerHeight * 0.96;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { clipPath: "inset(6% 0% 6% 0% round 28px)", opacity: 0.75 },
        {
          clipPath: "inset(0% 0% 0% 0% round 28px)",
          opacity: 1,
          duration: 0.95,
          ease: "expo.out",
          force3D: true,
          ...(immediate || alreadyVisible
            ? {}
            : {
                scrollTrigger: {
                  trigger: el,
                  start: "top 92%",
                  once: true,
                },
              }),
        }
      );

      if (media) {
        gsap.fromTo(
          media,
          { scale: 1.09 },
          {
            scale: 1,
            duration: 1.15,
            ease: "expo.out",
            force3D: true,
            ...(immediate || alreadyVisible
              ? {}
              : {
                  scrollTrigger: {
                    trigger: el,
                    start: "top 92%",
                    once: true,
                  },
                }),
          }
        );

        if (parallax && !isMobile) {
          gsap.to(media, {
            yPercent: -5,
            ease: "none",
            force3D: true,
            scrollTrigger: {
              trigger: el,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.55,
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
