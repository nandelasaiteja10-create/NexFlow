"use client";

import React from "react";
import { cn } from "@/lib/utils";

/**
 * Soft white specular glass reflection + cyan/purple chromatic sweep
 * driven by parent cursor coordinates (--gx, --gy, --spot-opacity).
 */
export function GlassReflection({
  tone = "dark",
  className,
}: {
  tone?: "dark" | "light";
  className?: string;
}) {
  return (
    <>
      {/* Cursor-linked white glass highlight */}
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
              ? "radial-gradient(200px circle at var(--gx, 50%) var(--gy, 50%), rgba(255, 255, 255, 0.16), transparent 65%)"
              : "radial-gradient(210px circle at var(--gx, 50%) var(--gy, 50%), rgba(255, 255, 255, 0.55), transparent 65%)",
        }}
      />
      {/* Static subtle top-edge glass sheen + diagonal moving chromatic tint */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-500"
        style={{
          opacity: "calc(0.28 + var(--spot-opacity, 0) * 0.42)",
          background:
            tone === "dark"
              ? "linear-gradient(125deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.02) 28%, rgba(6,182,212,0.05) 58%, rgba(168,85,247,0.09) 100%)"
              : "linear-gradient(125deg, rgba(255,255,255,0.65) 0%, rgba(255,255,255,0.08) 32%, rgba(6,182,212,0.06) 66%, rgba(124,58,237,0.08) 100%)",
        }}
      />
    </>
  );
}
