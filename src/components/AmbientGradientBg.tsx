"use client";

import React, { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Unified NexFlow animated gradient backdrop with floating blurred orbs
 * and smooth GPU-friendly mouse-responsive lighting.
 * Respects prefers-reduced-motion automatically via CSS.
 */
export function AmbientGradientBg({
  variant = "dark",
  interactive = true,
  className,
  children,
}: {
  variant?: "dark" | "light";
  interactive?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!interactive) return;
    const el = containerRef.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const handleMove = (e: PointerEvent) => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        const rect = el.getBoundingClientRect();
        const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 100));
        const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 100));
        el.style.setProperty("--mx", `${x.toFixed(1)}%`);
        el.style.setProperty("--my", `${y.toFixed(1)}%`);
      });
    };

    el.addEventListener("pointermove", handleMove, { passive: true });
    return () => {
      el.removeEventListener("pointermove", handleMove);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [interactive]);

  const isDark = variant === "dark";

  return (
    <div
      ref={containerRef}
      style={
        {
          "--mx": "50%",
          "--my": "32%",
        } as React.CSSProperties
      }
      className={cn(
        "relative overflow-hidden",
        isDark ? "nf-mesh-dark" : "nf-mesh-light",
        className
      )}
    >
      {/* Subtle geometric dot matrix */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0",
          isDark ? "dot-grid-dark opacity-45" : "dot-grid opacity-50"
        )}
      />

      {/* Floating blurred orbs — consistent electric blue / purple / cyan / soft violet palette */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className={cn(
            "absolute -left-28 -top-24 h-80 w-80 rounded-full blur-[96px] will-change-transform animate-float-slow sm:h-[26rem] sm:w-[26rem]",
            isDark ? "bg-[#2563EB]/30" : "bg-[#2563EB]/14"
          )}
        />
        <div
          className={cn(
            "absolute -right-24 top-1/4 h-72 w-72 rounded-full blur-[96px] will-change-transform animate-float-reverse sm:h-[24rem] sm:w-[24rem]",
            isDark ? "bg-[#06B6D4]/24" : "bg-[#06B6D4]/14"
          )}
        />
        <div
          className={cn(
            "absolute bottom-[-6rem] left-1/3 h-80 w-80 rounded-full blur-[104px] will-change-transform animate-float-slow [animation-delay:4s] sm:h-[26rem] sm:w-[26rem]",
            isDark ? "bg-[#7C3AED]/28" : "bg-[#7C3AED]/12"
          )}
        />
        <div
          className={cn(
            "absolute bottom-12 right-12 hidden h-64 w-64 rounded-full blur-[90px] will-change-transform animate-float-reverse [animation-delay:2.5s] sm:block",
            isDark ? "bg-[#A855F7]/22" : "bg-[#A855F7]/12"
          )}
        />
      </div>

      {/* Mouse-responsive soft radial spotlight */}
      {interactive && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            background: isDark
              ? "radial-gradient(520px circle at var(--mx) var(--my), rgba(6, 182, 212, 0.14), rgba(124, 58, 237, 0.09) 38%, transparent 72%)"
              : "radial-gradient(480px circle at var(--mx) var(--my), rgba(37, 99, 235, 0.10), rgba(168, 85, 247, 0.07) 40%, transparent 72%)",
          }}
        />
      )}

      <div className="relative z-10 flex h-full min-h-0 flex-col">{children}</div>
    </div>
  );
}
