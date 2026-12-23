"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Database,
  Layers,
  Lock,
  Server,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { AmbientGradientBg } from "@/components/AmbientGradientBg";
import { GlassDepthLayer, GlassTiltCard } from "@/components/glass/GlassTiltCard";
import { Floating3DIcon } from "@/components/glass/Floating3DIcon";
import { PublicFooter, PublicNav } from "@/components/PublicNav";

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#080B1F] text-slate-100">
      <PublicNav />

      {/* Hero */}
      <AmbientGradientBg variant="dark" className="py-16 sm:py-24">
        <div className="relative z-10 mx-auto max-w-5xl px-4 text-center sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#06B6D4]/30 bg-[#2563EB]/15 px-3 py-1 text-xs font-semibold text-cyan-200 backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5 text-cyan-300" /> About NexFlow AI
          </span>
          <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl">
            Eliminating Repetitive Manual Work With{" "}
            <span className="gradient-text">Responsible AI</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Modern teams waste thousands of hours manually keying invoices, chasing approvals,
            triaging customer tickets, and compiling spreadsheets. NexFlow AI unifies all of those
            workflows into one secure, natural-language operations platform backed by real backend
            APIs and Supabase PostgreSQL.
          </p>
        </div>
      </AmbientGradientBg>

      {/* Problem vs Solution */}
      <section className="nf-mesh-light py-16 text-slate-900 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-2">
            <GlassTiltCard
              tone="light"
              maxTilt={6}
              showOrb
              innerClassName="bg-gradient-to-br from-rose-50/75 via-white/80 to-purple-50/55 p-7"
            >
              <GlassDepthLayer depth={24}>
                <span className="inline-block rounded-full bg-rose-100 px-3 py-1 text-[11px] font-bold text-rose-700">
                  The Problem
                </span>
              </GlassDepthLayer>
              <GlassDepthLayer depth={20}>
                <h2 className="mt-4 text-2xl font-bold text-slate-900">
                  Disconnected Manual Operations
                </h2>
              </GlassDepthLayer>
              <ul className="mt-4 space-y-3 text-sm text-slate-700">
                {[
                  "Invoices & bills entered manually into spreadsheets, risking duplicate payments",
                  "Employee leave requests buried across Slack threads & emails with team overlaps",
                  "Customer support queries missing SLAs due to manual sorting",
                  "Purchase orders & payments stuck waiting on opaque approval chains",
                  "Delayed executive reports stitched together from fragmented tools",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-rose-500" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </GlassTiltCard>

            <GlassTiltCard
              tone="light"
              maxTilt={6}
              showOrb
              innerClassName="bg-gradient-to-br from-emerald-50/75 via-white/80 to-cyan-50/55 p-7"
            >
              <GlassDepthLayer depth={24}>
                <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-700">
                  The NexFlow AI Solution
                </span>
              </GlassDepthLayer>
              <GlassDepthLayer depth={20}>
                <h2 className="mt-4 text-2xl font-bold text-slate-900">
                  One Intelligent Automation Platform
                </h2>
              </GlassDepthLayer>
              <ul className="mt-4 space-y-3 text-sm text-slate-700">
                {[
                  "OCR extraction + ML fuzzy duplicate detection quarantines double bills automatically",
                  "AI-checked leave balances & instant department overlap alerts",
                  "NLP sentiment triage, SLA countdowns & one-click AI draft replies",
                  "Role-based (RBAC) approval engine with >$10k confirmation guardrails",
                  "Live Recharts dashboards, downloadable .md/.csv reports & immutable audit trail",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </GlassTiltCard>
          </div>
        </div>
      </section>

      {/* Full-Stack Architecture */}
      <section className="nf-mesh-light border-t border-[#7C3AED]/10 py-16 text-slate-900 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight">Full-Stack Architecture</h2>
            <p className="mt-2 text-sm text-slate-600">
              Clean separation between responsive React UI, validated REST API routes, Supabase
              PostgreSQL + Auth + Realtime, and modular AI engines.
            </p>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Layers,
                title: "Frontend Layer",
                tech: "Next.js 15 · React 19 · Tailwind CSS · Recharts",
                desc: "Responsive desktop & mobile UI with animated flows, command palette (Ctrl+K), search, filters, and live toast feedback.",
              },
              {
                icon: Server,
                title: "Backend API Layer",
                tech: "Next.js Route Handlers · Zod Validation",
                desc: "REST endpoints (/api/health, /api/invoices, /api/leave, /api/purchase-orders, /api/tickets, /api/audit) with strict schema validation.",
              },
              {
                icon: Database,
                title: "Auth & Database",
                tech: "Supabase Auth · PostgreSQL · RLS · Realtime",
                desc: "Normalized relational schema with Row Level Security policies, auto-profile creation trigger, and live Realtime subscriptions.",
              },
              {
                icon: Cpu,
                title: "AI Engine Suite",
                tech: "NLP · OCR · ML Dedup · RBAC Guardrails",
                desc: "Client-side natural-language command parser, invoice OCR extractor, fuzzy duplicate matcher, and zero-trust role enforcement.",
              },
            ].map((layer) => {
              const Icon = layer.icon;
              return (
                <GlassTiltCard key={layer.title} tone="light" maxTilt={11} showOrb innerClassName="p-6">
                  <Floating3DIcon
                    depth={36}
                    className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#2563EB]/15 via-[#7C3AED]/15 to-[#06B6D4]/20 text-[#2563EB] ring-1 ring-[#7C3AED]/20"
                  >
                    <Icon className="h-5 w-5" />
                  </Floating3DIcon>
                  <GlassDepthLayer depth={22}>
                    <h3 className="mt-4 text-base font-bold text-slate-900">{layer.title}</h3>
                    <p className="mt-1 font-mono text-[10.5px] font-semibold text-[#7C3AED]">
                      {layer.tech}
                    </p>
                  </GlassDepthLayer>
                  <GlassDepthLayer depth={12}>
                    <p className="mt-2.5 text-xs leading-relaxed text-slate-600">{layer.desc}</p>
                  </GlassDepthLayer>
                </GlassTiltCard>
              );
            })}
          </div>

          <div className="mt-12 grid gap-4 rounded-2xl nf-glass-card p-6 sm:grid-cols-3">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-6 w-6 text-emerald-600" />
              <div>
                <p className="text-sm font-bold">Zero-Trust RBAC</p>
                <p className="text-xs text-slate-500">Enforced in UI &amp; Postgres RLS</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Zap className="h-6 w-6 text-indigo-600" />
              <div>
                <p className="text-sm font-bold">Real-Time Sync</p>
                <p className="text-xs text-slate-500">Supabase Realtime channels</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Lock className="h-6 w-6 text-violet-600" />
              <div>
                <p className="text-sm font-bold">Immutable Audit Log</p>
                <p className="text-xs text-slate-500">Tracks allowed &amp; denied actions</p>
              </div>
            </div>
          </div>

          <div className="mt-10 flex justify-center gap-3">
            <Link
              href="/features"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              Explore Features
            </Link>
            <Link
              href="/register"
              className="nf-btn-gradient inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-semibold"
            >
              Get Started <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
