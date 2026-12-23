"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { GradientBorder } from "@/components/glass/GradientBorder";
import { MouseSpotlight } from "@/components/glass/MouseSpotlight";
import { GlassReflection } from "@/components/glass/GlassReflection";

interface GlassTiltCardProps {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  tone?: "dark" | "light";
  maxTilt?: number;
  scale?: number;
  showOrb?: boolean;
  onClick?: () => void;
  style?: React.CSSProperties;
  radiusClass?: string;
  innerRadiusClass?: string;
}

/**
 * Premium 3D Glassmorphism Tilt Card.
 * - Direct DOM transform + CSS custom property updates via rAF (60-120fps, zero re-renders).
 * - Desktop: full mouse-following rotateX / rotateY + spotlight + reflection + scale.
 * - Tablet: reduced tilt intensity.
 * - Mobile / coarse pointer: disables mouse tracking cleanly for touch-friendly UX.
 * - Respects prefers-reduced-motion automatically.
 */
export function GlassTiltCard({
  children,
  className,
  innerClassName,
  tone = "dark",
  maxTilt = 11,
  scale = 1.024,
  showOrb = false,
  onClick,
  style,
  radiusClass = "rounded-2xl",
  innerRadiusClass = "rounded-[15px]",
}: GlassTiltCardProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const getEffectiveTilt = () => {
    if (typeof window === "undefined") return 0;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return 0;
    if (window.matchMedia("(pointer: coarse)").matches) return 0;
    const w = window.innerWidth;
    if (w < 640) return 0;
    if (w < 1024) return Math.min(maxTilt, 5.5);
    return maxTilt;
  };

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === "touch") return;
      const tiltEl = tiltRef.current;
      if (!tiltEl) return;

      const effectiveTilt = getEffectiveTilt();
      if (effectiveTilt === 0) return;

      const clientX = e.clientX;
      const clientY = e.clientY;

      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        const rect = tiltEl.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        const px = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        const py = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));

        const rotateY = (px - 0.5) * 2 * effectiveTilt;
        const rotateX = (0.5 - py) * 2 * effectiveTilt;

        // Perspective-reactive shadow shifts subtly opposite cursor
        const shadowX = (-rotateY * 1.4).toFixed(1);
        const shadowY = (rotateX * 1.4 + 18).toFixed(1);

        tiltEl.style.transition = "transform 110ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 180ms ease";
        tiltEl.style.transform = `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(${scale}, ${scale}, ${scale})`;
        tiltEl.style.setProperty("--gx", `${(px * 100).toFixed(1)}%`);
        tiltEl.style.setProperty("--gy", `${(py * 100).toFixed(1)}%`);
        tiltEl.style.setProperty("--spot-opacity", "1");
        tiltEl.style.boxShadow =
          tone === "dark"
            ? `${shadowX}px ${shadowY}px 48px -16px rgba(37, 99, 235, 0.38), 0 0 28px -12px rgba(6, 182, 212, 0.28)`
            : `${shadowX}px ${shadowY}px 42px -18px rgba(37, 99, 235, 0.24), 0 8px 24px -12px rgba(124, 58, 237, 0.16)`;
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [maxTilt, scale, tone]
  );

  const handlePointerEnter = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    setHovered(true);
  }, []);

  const handlePointerLeave = useCallback(() => {
    setHovered(false);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const tiltEl = tiltRef.current;
    if (!tiltEl) return;
    // Spring-like smooth return to neutral plane
    tiltEl.style.transition =
      "transform 520ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 520ms ease";
    tiltEl.style.transform = "rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)";
    tiltEl.style.setProperty("--spot-opacity", "0");
    tiltEl.style.boxShadow = "";
  }, []);

  const Tag = onClick ? "button" : "div";

  return (
    <div
      ref={wrapperRef}
      style={style}
      className={cn("nf-tilt-perspective group relative", className)}
      onPointerMove={handlePointerMove}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
    >
      <div
        ref={tiltRef}
        className={cn(
          "nf-tilt-inner h-full w-full transition-transform duration-300 active:scale-[0.99]",
          radiusClass
        )}
        style={
          {
            "--gx": "50%",
            "--gy": "35%",
            "--spot-opacity": "0",
          } as React.CSSProperties
        }
      >
        <GradientBorder
          tone={tone}
          active={hovered}
          radiusClass={radiusClass}
          innerRadiusClass={innerRadiusClass}
          className="h-full"
          innerClassName={cn(
            "relative overflow-hidden nf-preserve-3d",
            tone === "dark" ? "nf-glass-3d-surface-dark" : "nf-glass-3d-surface-light"
          )}
        >
          {/* Floating decorative corner orb inside glass */}
          {showOrb && (
            <div
              aria-hidden="true"
              style={{ transform: "translateZ(12px)" }}
              className={cn(
                "pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full blur-2xl transition-opacity duration-500",
                tone === "dark"
                  ? "bg-gradient-to-br from-[#06B6D4]/30 via-[#2563EB]/25 to-[#A855F7]/30 opacity-60 group-hover:opacity-100"
                  : "bg-gradient-to-br from-[#06B6D4]/20 via-[#2563EB]/16 to-[#A855F7]/20 opacity-50 group-hover:opacity-90"
              )}
            />
          )}

          {/* Cursor-following spotlight + glass specular reflections */}
          <MouseSpotlight tone={tone} />
          <GlassReflection tone={tone} />

          {/* Interactive 3D content plane */}
          <Tag
            {...(onClick ? { type: "button" as const, onClick } : {})}
            className={cn(
              "relative z-10 flex h-full w-full flex-col text-left nf-preserve-3d focus:outline-none",
              onClick && "cursor-pointer",
              innerClassName
            )}
          >
            {children}
          </Tag>
        </GradientBorder>
      </div>
    </div>
  );
}

/**
 * Convenience helper to float headings, badges, or metrics on the Z-axis
 * inside a GlassTiltCard.
 */
export function GlassDepthLayer({
  children,
  depth = 20,
  className,
}: {
  children: React.ReactNode;
  depth?: number;
  className?: string;
}) {
  return (
    <div
      style={{
        transform: `translateZ(${depth}px)`,
        transformStyle: "preserve-3d",
      }}
      className={className}
    >
      {children}
    </div>
  );
}
