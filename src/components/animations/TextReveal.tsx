"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { cn } from "@/lib/utils/format";

gsap.registerPlugin(ScrollTrigger);

interface TextRevealProps {
  text: string;
  as?: "h1" | "h2" | "h3" | "p" | "span";
  className?: string;
  delay?: number;
  immediate?: boolean;
  highlightWords?: string[];
}

export function TextReveal({
  text,
  as: Tag = "h2",
  className,
  delay = 0,
  immediate = false,
  highlightWords = [],
}: TextRevealProps) {
  const containerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const words = el.querySelectorAll(".vv-word-inner");

    if (prefersReduced) {
      gsap.set(words, { yPercent: 0, opacity: 1 });
      return;
    }

    const rect = el.getBoundingClientRect();
    const alreadyVisible = rect.top < window.innerHeight * 0.96;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        words,
        { yPercent: 105, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.78,
          stagger: 0.04,
          delay,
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
    }, el);

    return () => ctx.revert();
  }, [delay, immediate, text]);

  const lines = text.split("\n");
  const normalizedHighlights = highlightWords.map((w) => w.toLowerCase());

  return (
    <Tag ref={containerRef as React.RefObject<never>} className={cn(className)}>
      {lines.map((line, lineIdx) => {
        const words = line.split(" ");
        return (
          <span key={lineIdx} className="block">
            {words.map((word, idx) => {
              const clean = word.replace(/[.,!?]/g, "").toLowerCase();
              const isHighlighted = normalizedHighlights.includes(clean);
              return (
                <span key={`${lineIdx}-${idx}`}>
                  <span className="inline-block overflow-hidden align-bottom pb-[0.06em]">
                    <span
                      className={cn(
                        "vv-word-inner inline-block will-change-transform",
                        isHighlighted && "text-[#0284C7]"
                      )}
                    >
                      {word}
                    </span>
                  </span>
                  {idx < words.length - 1 ? " " : ""}
                </span>
              );
            })}
          </span>
        );
      })}
    </Tag>
  );
}
