"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Clock,
  Github,
  Linkedin,
  Mail,
  ShieldCheck,
  Sparkles,
  Twitter,
} from "lucide-react";
import { cn } from "@/lib/utils";

const QUICK_LINKS = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Features", href: "/features" },
  { label: "Contact", href: "#contact" },
];

const RESOURCE_LINKS = [
  { label: "Documentation", href: "/about" },
  { label: "Help Center", href: "/features" },
  { label: "Privacy Policy", href: "/about#privacy" },
  { label: "Terms and Conditions", href: "/about#terms" },
];

const SOCIALS = [
  { label: "GitHub", href: "https://github.com", icon: Github },
  { label: "Twitter", href: "https://x.com", icon: Twitter },
  { label: "LinkedIn", href: "https://linkedin.com", icon: Linkedin },
  { label: "Email", href: "mailto:support@nexflow.io", icon: Mail },
];

export function Footer() {
  const footerRef = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = footerRef.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <footer
      id="contact"
      ref={footerRef}
      className="relative overflow-hidden bg-[#080B1F] text-slate-300"
    >
      {/* Top glowing gradient hairline */}
      <div
        aria-hidden="true"
        className="h-[1px] w-full bg-gradient-to-r from-transparent via-[#06B6D4]/70 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/4 h-72 w-72 rounded-full bg-[#2563EB]/20 blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-1/4 h-72 w-72 rounded-full bg-[#7C3AED]/22 blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="dot-grid-dark pointer-events-none absolute inset-0 opacity-30"
      />

      <div
        className={cn(
          "relative z-10 mx-auto max-w-7xl px-4 pb-10 pt-16 transition-all duration-700 ease-out sm:px-6 lg:px-8",
          visible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
        )}
      >
        {/* Main Footer Grid */}
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <Link href="/" className="group inline-flex items-center gap-3">
              <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] via-[#7C3AED] to-[#06B6D4] shadow-lg shadow-[#2563EB]/35 transition-transform duration-300 group-hover:scale-105">
                <Sparkles className="h-5 w-5 text-white" />
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#080B1F] bg-emerald-400" />
              </div>
              <span className="text-lg font-extrabold tracking-[0.06em] text-white">
                NEXFLOW
              </span>
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
              Centralized business process automation that turns repetitive invoices, approvals,
              support queries, and reporting into intelligent, audited workflows.
            </p>

            {/* Social Icons */}
            <div className="mt-6 flex items-center gap-2.5">
              {SOCIALS.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    target={social.href.startsWith("http") ? "_blank" : undefined}
                    rel={social.href.startsWith("http") ? "noreferrer" : undefined}
                    aria-label={social.label}
                    className="nf-glass-dark group/icon flex h-10 w-10 items-center justify-center rounded-xl text-slate-300 transition-all duration-300 hover:-translate-y-1 hover:border-[#06B6D4]/50 hover:text-white hover:shadow-[0_10px_24px_-8px_rgba(6,182,212,0.5)]"
                  >
                    <Icon className="h-4 w-4 transition-transform duration-300 group-hover/icon:scale-110" />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2 lg:col-start-6">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-white">
              Quick Links
            </h3>
            <ul className="mt-4 space-y-3 text-sm">
              {QUICK_LINKS.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="nf-footer-link text-slate-400">
                    <span>{link.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-white">
              Resources
            </h3>
            <ul className="mt-4 space-y-3 text-sm">
              {RESOURCE_LINKS.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="nf-footer-link text-slate-400">
                    <span>{link.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-white">
              Contact
            </h3>
            <div className="nf-glass-dark mt-4 space-y-3 rounded-2xl p-4 text-xs">
              <a
                href="mailto:support@nexflow.io"
                className="group/mail flex items-center justify-between gap-2 text-slate-200 transition hover:text-cyan-300"
              >
                <span className="inline-flex items-center gap-2 font-medium">
                  <Mail className="h-4 w-4 text-[#06B6D4]" />
                  support@nexflow.io
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 transition group-hover/mail:-translate-y-0.5 group-hover/mail:translate-x-0.5 group-hover/mail:text-cyan-300" />
              </a>
              <div className="flex items-center gap-2 text-slate-400">
                <Clock className="h-3.5 w-3.5 shrink-0 text-[#A855F7]" />
                <span>Support: Mon–Fri, 9:00 AM – 6:00 PM IST</span>
              </div>
              <div className="flex items-center gap-2 border-t border-white/10 pt-2.5 text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                <span>Enterprise RBAC &amp; Audit-Ready Platform</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row">
          <p className="font-medium text-slate-300">© 2026 NEXFLOW. All Rights Reserved.</p>
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse-dot" />
            <span>All systems operational</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
