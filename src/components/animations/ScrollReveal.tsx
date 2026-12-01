"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { cn } from "@/lib/utils/format";

gsap.registerPlugin(ScrollTrigger);

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  id?: string;
  delay?: number;
  y?: number;
  immediate?: boolean;
  staggerSelector?: string;
}

export function ScrollReveal({
  children,
  className,
  id,
  delay = 0,
  y = 22,
  immediate = false,
  staggerSelector,
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    const targets = staggerSelector
      ? el.querySelectorAll(staggerSelector)
      : [el];
    if (targets.length === 0) return;

    const rect = el.getBoundingClientRect();
    const alreadyVisible = rect.top < window.innerHeight * 0.96;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        targets,
        { y, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.72,
          stagger: staggerSelector ? 0.08 : 0,
          delay,
          ease: "expo.out",
          force3D: true,
          ...(immediate || alreadyVisible
            ? {}
            : {
                scrollTrigger: {
                  trigger: el,
                  start: "top 95%",
                  once: true,
                },
              }),
        }
      );
    }, el);

    return () => ctx.revert();
  }, [delay, immediate, staggerSelector, y]);

  return (
    <div ref={ref} id={id} className={cn(className)}>
      {children}
    </div>
  );
}
