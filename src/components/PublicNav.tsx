"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Menu, Sparkles, X } from "lucide-react";
import { useNexFlow } from "@/lib/store";
import { Footer } from "@/components/Footer";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/features", label: "Features" },
];

export function PublicNav() {
  const pathname = usePathname();
  const { isAuthenticated } = useNexFlow();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#080B1F]/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="group flex items-center gap-2.5">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] via-[#7C3AED] to-[#06B6D4] shadow-lg shadow-[#2563EB]/30 transition-transform duration-300 group-hover:scale-105">
            <Sparkles className="h-5 w-5 text-white" />
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#080B1F] bg-emerald-400" />
          </div>
          <span className="text-[16px] font-extrabold tracking-[0.06em] text-white">
            NEXFLOW
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "rounded-lg px-3.5 py-2 text-sm font-medium transition",
                  active
                    ? "nf-nav-active text-white"
                    : "text-slate-300 hover:bg-white/[0.07] hover:text-white"
                )}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          {isAuthenticated ? (
            <Link
              href="/dashboard"
              className="nf-btn-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
            >
              Open Dashboard <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10 hover:text-white"
              >
                Log in
              </Link>
              <Link
                href="/register"
                className="nf-btn-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
              >
                Register <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle navigation menu"
          className="rounded-lg p-2 text-slate-200 hover:bg-white/10 md:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div className="border-t border-white/10 bg-[#0B1020] px-4 py-4 md:hidden animate-fade-in">
          <div className="flex flex-col gap-1">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "rounded-xl px-3.5 py-2.5 text-sm font-medium",
                  pathname === l.href
                    ? "bg-indigo-600/25 text-white"
                    : "text-slate-300 hover:bg-white/5 hover:text-white"
                )}
              >
                {l.label}
              </Link>
            ))}
          </div>
          <div className="mt-3 flex gap-2 border-t border-white/10 pt-3">
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="flex-1 rounded-xl border border-white/15 py-2 text-center text-xs font-semibold text-white"
            >
              Log in
            </Link>
            <Link
              href="/register"
              onClick={() => setOpen(false)}
              className="flex-1 rounded-xl bg-indigo-600 py-2 text-center text-xs font-semibold text-white"
            >
              Register
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

export function PublicFooter() {
  return <Footer />;
}
