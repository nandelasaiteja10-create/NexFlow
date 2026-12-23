"use client";

import React from "react";
import { cn } from "@/lib/utils";

/**
 * Animated glowing gradient border wrapper (blue → cyan → purple → soft violet)
 * using crisp 1px outer frame technique for sharp Retina corners.
 */
export function GradientBorder({
  children,
  className,
  innerClassName,
  radiusClass = "rounded-2xl",
  innerRadiusClass = "rounded-[15px]",
  active = false,
  tone = "dark",
}: {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  radiusClass?: string;
  innerRadiusClass?: string;
  active?: boolean;
  tone?: "dark" | "light";
}) {
  return (
    <div
      className={cn(
        "relative p-[1px] transition-all duration-300",
        radiusClass,
        className
      )}
      style={{
        background: active
          ? "linear-gradient(125deg, rgba(6,182,212,0.85) 0%, rgba(37,99,235,0.75) 35%, rgba(124,58,237,0.82) 70%, rgba(168,85,247,0.75) 100%)"
          : tone === "dark"
          ? "linear-gradient(135deg, rgba(255,255,255,0.16) 0%, rgba(37,99,235,0.22) 38%, rgba(124,58,237,0.26) 72%, rgba(6,182,212,0.22) 100%)"
          : "linear-gradient(135deg, rgba(255,255,255,0.92) 0%, rgba(37,99,235,0.18) 38%, rgba(124,58,237,0.22) 72%, rgba(6,182,212,0.22) 100%)",
      }}
    >
      <div className={cn("h-full w-full", innerRadiusClass, innerClassName)}>{children}</div>
    </div>
  );
}
