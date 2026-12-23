"use client";

import React from "react";
import { cn } from "@/lib/utils";

/**
 * Icon container elevated on the Z-axis above its parent GlassTiltCard plane
 * with subtle independent floating motion and ambient glow shadow.
 */
export function Floating3DIcon({
  children,
  className,
  depth = 34,
  float = true,
}: {
  children: React.ReactNode;
  className?: string;
  depth?: number;
  float?: boolean;
}) {
  return (
    <div
      style={{
        transform: `translateZ(${depth}px)`,
        transformStyle: "preserve-3d",
      }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center shadow-[0_12px_24px_-10px_rgba(37,99,235,0.4)] transition-transform duration-300",
        float && "nf-float-3d",
        className
      )}
    >
      {children}
    </div>
  );
}
