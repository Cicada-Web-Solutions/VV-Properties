"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils/format";

interface MagneticButtonProps {
  children: React.ReactNode;
  href?: string;
  onClick?: () => void;
  variant?: "sky" | "dark" | "white-arrow" | "outline";
  className?: string;
  showArrowCircle?: boolean;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  external?: boolean;
}

export function MagneticButton({
  children,
  href,
  onClick,
  variant = "white-arrow",
  className,
  showArrowCircle = false,
  type = "button",
  disabled = false,
  external = false,
}: MagneticButtonProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (typeof window === "undefined") return;
    const canHover =
      window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!canHover || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const relX = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
    const relY = (e.clientY - (rect.top + rect.height / 2)) * 0.16;
    setOffset({ x: relX, y: relY });
  };

  const handleMouseLeave = () => {
    setOffset({ x: 0, y: 0 });
  };

  const baseStyles =
    "group relative inline-flex items-center justify-center gap-3 rounded-full text-[15px] font-medium whitespace-nowrap transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284C7] disabled:opacity-50 disabled:pointer-events-none";

  const variantStyles = {
    sky: "bg-[#38BDF8] text-[#090D12] hover:bg-[#0284C7] hover:text-white px-6 py-3.5 shadow-sm",
    dark: "bg-[#111111] text-white hover:bg-[#0284C7] px-6 py-3.5",
    "white-arrow":
      "bg-white text-[#111111] border border-[#E2E8F0] hover:border-[#38BDF8] pl-6 pr-2 py-2 shadow-sm",
    outline:
      "bg-transparent text-current border border-current/25 hover:border-[#38BDF8] px-6 py-3",
  }[variant];

  const inner = (
    <span className="inline-flex items-center gap-3">
      <span>{children}</span>
      {showArrowCircle && (
        <span
          className={cn(
            "inline-flex h-10 w-10 items-center justify-center rounded-full transition-transform duration-300 group-hover:rotate-45",
            variant === "dark"
              ? "bg-[#38BDF8] text-[#090D12]"
              : "bg-[#38BDF8] text-[#090D12] group-hover:bg-[#0284C7] group-hover:text-white"
          )}
        >
          <ArrowUpRight className="h-4 w-4 stroke-[2.2]" />
        </span>
      )}
    </span>
  );

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        transition: offset.x === 0 ? "transform 0.35s cubic-bezier(0.22,1,0.36,1)" : "none",
      }}
      className="inline-block"
    >
      {href ? (
        external ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(baseStyles, variantStyles, className)}
          >
            {inner}
          </a>
        ) : (
          <Link href={href} className={cn(baseStyles, variantStyles, className)}>
            {inner}
          </Link>
        )
      ) : (
        <button
          type={type}
          onClick={onClick}
          disabled={disabled}
          className={cn(baseStyles, variantStyles, className)}
        >
          {inner}
        </button>
      )}
    </div>
  );
}
