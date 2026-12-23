"use client";

import React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Bot,
  Cpu,
  FileScan,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";
import { AmbientGradientBg } from "@/components/AmbientGradientBg";

const NeuralNetworkBackground = dynamic(
  () =>
    import("@/components/NeuralNetworkBackground").then(
      (mod) => mod.NeuralNetworkBackground
    ),
  { ssr: false }
);

const MINI_MODELS = [
  {
    icon: Bot,
    name: "Intent & Action LLM Agent",
    desc: "Natural-language task execution & routing",
    color: "text-blue-300 bg-[#2563EB]/20 ring-1 ring-inset ring-[#2563EB]/30",
  },
  {
    icon: FileScan,
    name: "OCR Document Engine",
    desc: "Extracts invoice fields & line items automatically",
    color: "text-cyan-300 bg-[#06B6D4]/20 ring-1 ring-inset ring-[#06B6D4]/30",
  },
  {
    icon: ShieldAlert,
    name: "ML Duplicate Detector",
    desc: "Catches double billing before money leaves",
    color: "text-rose-300 bg-rose-500/20 ring-1 ring-inset ring-rose-400/30",
  },
  {
    icon: Cpu,
    name: "NLP Sentiment & Triage",
    desc: "Prioritizes urgent customer queries & drafts replies",
    color: "text-violet-300 bg-[#A855F7]/20 ring-1 ring-inset ring-[#A855F7]/30",
  },
  {
    icon: Workflow,
    name: "RBAC Policy Engine",
    desc: "Role guardrails + >$10k holds + full audit log",
    color: "text-purple-200 bg-[#7C3AED]/25 ring-1 ring-inset ring-[#7C3AED]/35",
  },
];

export function AuthSplitLayout({
  children,
  badge,
  heading,
  subheading,
}: {
  children: React.ReactNode;
  badge: string;
  heading: string;
  subheading: string;
}) {
  return (
    <div className="relative grid min-h-screen bg-[#050918] lg:grid-cols-12">
      {/* Subtle 3D Neural Network backdrop behind Auth screens */}
      <NeuralNetworkBackground />

      {/* Left Animated Showcase Panel */}
      <div className="relative z-10 hidden flex-col justify-between bg-[#080B1F]/78 p-10 text-white backdrop-blur-[3px] lg:col-span-5 lg:flex xl:col-span-6 xl:p-14">
        <div className="flex h-full flex-col justify-between">
          {/* Brand */}
          <Link href="/" className="group relative z-10 inline-flex w-fit items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] via-[#7C3AED] to-[#06B6D4] shadow-lg shadow-[#2563EB]/35 transition-transform duration-300 group-hover:scale-105">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="block text-lg font-extrabold tracking-[0.06em] text-white">
                NEXFLOW
              </span>
              <p className="text-[11px] text-slate-300/80">Intelligent Business Process Automation</p>
            </div>
          </Link>

          {/* Center Narrative */}
          <div className="my-10 max-w-lg animate-fade-up">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#06B6D4]/30 bg-[#2563EB]/15 px-3 py-1 text-[11px] font-semibold text-cyan-200 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              {badge}
            </span>
            <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight xl:text-4xl">
              {heading}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">{subheading}</p>

            {/* AI Model Stack */}
            <div className="mt-8 space-y-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                Powered by 5 Integrated AI &amp; Automation Engines
              </p>
              {MINI_MODELS.map((m, idx) => {
                const Icon = m.icon;
                return (
                  <div
                    key={m.name}
                    style={{ animationDelay: `${idx * 80 + 120}ms` }}
                    className="nf-glass-dark flex items-center gap-3 rounded-xl px-3.5 py-2.5 animate-fade-up"
                  >
                    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${m.color}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-white">{m.name}</p>
                      <p className="truncate text-[11px] text-slate-300/80">{m.desc}</p>
                    </div>
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse-dot" />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Footer Trust Row */}
          <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-300/80">
            <span className="inline-flex items-center gap-1.5 text-emerald-300">
              <ShieldCheck className="h-4 w-4" /> Role-Based Access Control
            </span>
            <span>•</span>
            <span>Supabase Auth + Postgres</span>
            <span>•</span>
            <span>Immutable Audit Log</span>
          </div>
        </div>
      </div>

      {/* Right Ambient Gradient Form Panel */}
      <AmbientGradientBg
        variant="light"
        className="z-10 flex flex-col justify-center px-6 py-10 sm:px-10 lg:col-span-7 xl:col-span-6"
      >
        <div className="flex flex-1 flex-col justify-center">
          {/* Mobile Brand Header */}
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] via-[#7C3AED] to-[#06B6D4] text-white shadow-md">
                <Sparkles className="h-4 w-4" />
              </div>
              <span className="text-base font-extrabold tracking-[0.06em] text-slate-900">
                NEXFLOW
              </span>
            </Link>
            <Link href="/" className="text-xs font-semibold text-[#2563EB] hover:underline">
              ← Home
            </Link>
          </div>

          <div className="mx-auto w-full max-w-md animate-fade-up">
            <div className="shimmer-border rounded-[20px] p-[1px] shadow-elevated">
              <div className="rounded-[19px] bg-white/90 backdrop-blur-xl">{children}</div>
            </div>
          </div>
        </div>
      </AmbientGradientBg>
    </div>
  );
}
