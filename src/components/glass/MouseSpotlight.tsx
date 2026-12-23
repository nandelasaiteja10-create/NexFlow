"use client";

import React from "react";
import { cn } from "@/lib/utils";

/**
 * Independent mouse-following radial spotlight rendered purely via
 * parent CSS custom properties (--gx, --gy, --spot-opacity) — zero re-renders.
 */
export function MouseSpotlight({
  tone = "dark",
  className,
}: {
  tone?: "dark" | "light";
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300",
        className
      )}
      style={{
        opacity: "var(--spot-opacity, 0)",
        background:
          tone === "dark"
            ? "radial-gradient(280px circle at var(--gx, 50%) var(--gy, 50%), rgba(6, 182, 212, 0.28), rgba(124, 58, 237, 0.18) 42%, transparent 74%)"
            : "radial-gradient(260px circle at var(--gx, 50%) var(--gy, 50%), rgba(37, 99, 235, 0.15), rgba(168, 85, 247, 0.12) 44%, transparent 76%)",
      }}
    />
  );
}
