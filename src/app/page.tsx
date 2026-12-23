"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bot,
  CheckCircle2,
  Cpu,
  FileScan,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Workflow,
  Zap,
} from "lucide-react";
import { AI_MODELS, HOW_IT_WORKS_STEPS } from "@/components/AiStackData";
import { GlassDepthLayer, GlassTiltCard } from "@/components/glass/GlassTiltCard";
import { Floating3DIcon } from "@/components/glass/Floating3DIcon";
import { PublicFooter, PublicNav } from "@/components/PublicNav";
import { useNexFlow } from "@/lib/store";

const NeuralNetworkBackground = dynamic(
  () =>
    import("@/components/NeuralNetworkBackground").then(
      (mod) => mod.NeuralNetworkBackground
    ),
  { ssr: false }
);

const MODEL_ICONS = [Bot, FileScan, ShieldAlert, Cpu, ShieldCheck];

export default function LandingPage() {
  const router = useRouter();
  const { demoLogin } = useNexFlow();
  const [previewTab, setPreviewTab] = useState<"assistant" | "ocr" | "analytics">("assistant");

  const handleLaunchDemo = () => {
    demoLogin("admin");
    router.push("/dashboard");
  };

  return (
    <div className="relative min-h-screen bg-[#050918] text-slate-100">
      {/* Continuous Cinematic 3D Neural Network WebGL Backdrop */}
      <NeuralNetworkBackground />

      <div className="relative z-10">
        <PublicNav />

        {/* Hero Section */}
        <section className="relative pb-20 pt-16 sm:pt-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-semibold text-indigo-200 animate-fade-up">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse-dot" />
              Next-Gen Business Process Automation Platform
            </div>

            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-6xl sm:leading-[1.08] animate-fade-up delay-100">
              Automate Every Business Workflow With{" "}
              <span className="gradient-text">Intelligent AI</span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg animate-fade-up delay-200">
              Replace repetitive invoice processing, leave approvals, purchase orders, customer
              triage, and reporting with one centralized AI platform — governed by real-time RBAC
              security and an immutable audit log.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5 animate-fade-up delay-300">
              <Link
                href="/register"
                className="nf-btn-gradient inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-semibold"
              >
                Create Free Account <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="nf-glass-dark inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-semibold text-white"
              >
                Log In
              </Link>
            </div>

            {/* Key Impact Numbers */}
            <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-4 animate-fade-up delay-400">
              {[
                { value: "94%", label: "Automation Rate" },
                { value: "99.5%", label: "Duplicate Catch Rate" },
                { value: "142+ hrs", label: "Saved Monthly" },
                { value: "5 AI", label: "Integrated Engines" },
              ].map((stat) => (
                <GlassTiltCard
                  key={stat.label}
                  tone="dark"
                  maxTilt={12}
                  showOrb
                  innerClassName="items-center justify-center px-4 py-5 text-center"
                >
                  <GlassDepthLayer depth={28}>
                    <p className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                      {stat.value}
                    </p>
                  </GlassDepthLayer>
                  <GlassDepthLayer depth={16}>
                    <p className="mt-1 text-xs text-slate-300/85">{stat.label}</p>
                  </GlassDepthLayer>
                </GlassTiltCard>
              ))}
            </div>
          </div>

          {/* Interactive Floating Dashboard Preview */}
          <div className="mx-auto mt-14 max-w-5xl animate-fade-up delay-500">
            <div className="shimmer-border rounded-3xl p-[1px] shadow-glow-lg">
              <div className="overflow-hidden rounded-[23px] bg-[#0E1428]">
                {/* Window Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                    <span className="ml-2 font-mono text-[11px] text-slate-400">
                      nexflow.ai/dashboard
                    </span>
                  </div>
                  <div className="flex gap-1.5 rounded-xl bg-white/5 p-1">
                    {(
                      [
                        { id: "assistant", label: "AI Assistant" },
                        { id: "ocr", label: "OCR & Dedup" },
                        { id: "analytics", label: "Live Metrics" },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        onClick={() => setPreviewTab(t.id)}
                        className={`rounded-lg px-3 py-1 text-[11px] font-semibold transition ${
                          previewTab === t.id
                            ? "bg-indigo-600 text-white"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Preview Body */}
                <div className="p-6 sm:p-8">
                  {previewTab === "assistant" && (
                    <div className="grid gap-4 md:grid-cols-12 animate-fade-in">
                      <div className="space-y-3 md:col-span-7">
                        <div className="ml-auto max-w-sm rounded-2xl rounded-tr-sm bg-indigo-600 px-4 py-2.5 text-xs font-medium text-white">
                          &ldquo;Detect duplicate invoices and summarize today&apos;s approvals&rdquo;
                        </div>
                        <div className="rounded-2xl rounded-tl-sm border border-white/10 bg-white/[0.04] p-4 text-xs leading-relaxed text-slate-200">
                          <div className="mb-2 flex items-center gap-2">
                            <Bot className="h-4 w-4 text-indigo-400" />
                            <span className="font-bold text-white">NexFlow AI</span>
                            <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                              RBAC Authorized
                            </span>
                          </div>
                          Scanned <strong>10 invoices</strong> and quarantined{" "}
                          <strong className="text-rose-300">2 duplicate pairs</strong> saving{" "}
                          <strong className="text-emerald-300">$13,716</strong>. Also found{" "}
                          <strong>7 approvals</strong> ready for review across Finance, HR &amp; Procurement.
                        </div>
                      </div>
                      <div className="space-y-2.5 md:col-span-5">
                        <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3.5 text-xs animate-float">
                          <p className="font-bold text-rose-200">INV-1042 ↔ INV-1044</p>
                          <p className="mt-0.5 text-[11px] text-rose-300/90">
                            99.6% similarity · $8,856 blocked automatically
                          </p>
                        </div>
                        <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3.5 text-xs">
                          <p className="font-bold text-emerald-200">Audit Trail Verified</p>
                          <p className="mt-0.5 text-[11px] text-emerald-300/90">
                            Every AI action &amp; denial logged in real time
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {previewTab === "ocr" && (
                    <div className="grid gap-4 md:grid-cols-2 animate-fade-in">
                      <div className="rounded-xl border border-white/10 bg-black/30 p-4 font-mono text-[11px] leading-relaxed text-slate-300">
                        <p className="mb-2 text-[10px] uppercase tracking-wider text-cyan-300">
                          Raw Document Input
                        </p>
                        CloudScale Infrastructure<br />
                        Invoice #: INV-1042-COPY<br />
                        PO Reference: PO-2088<br />
                        H100 Inference Cluster ... $6,400.00<br />
                        Managed Postgres HA ...... $1,200.00<br />
                        <span className="text-white">TOTAL DUE: $8,856.00</span>
                      </div>
                      <div className="space-y-2.5 rounded-xl border border-cyan-400/30 bg-cyan-500/10 p-4 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white">Structured OCR Output</span>
                          <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                            99.4% Confidence
                          </span>
                        </div>
                        <p className="text-slate-300">Vendor: <strong className="text-white">CloudScale Infrastructure</strong></p>
                        <p className="text-slate-300">PO Link: <strong className="font-mono text-cyan-200">PO-2088</strong></p>
                        <div className="rounded-lg bg-rose-500/20 p-2.5 text-[11px] font-semibold text-rose-200">
                          ⚠ Duplicate Match Detected (99.5% vs INV-1042) — Quarantined!
                        </div>
                      </div>
                    </div>
                  )}

                  {previewTab === "analytics" && (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 animate-fade-in">
                      {[
                        { label: "Valid Spend", val: "$50,760", delta: "Tracked Live", color: "text-white" },
                        { label: "Dupes Saved", val: "$13,716", delta: "2 Blocked", color: "text-emerald-300" },
                        { label: "Automation", val: "94%", delta: "+18% MoM", color: "text-indigo-300" },
                        { label: "Open SLA", val: "38 min", delta: "TKT-882 Urgent", color: "text-amber-300" },
                      ].map((m) => (
                        <div key={m.label} className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                          <p className="text-[11px] text-slate-400">{m.label}</p>
                          <p className={`mt-1 text-2xl font-bold ${m.color}`}>{m.val}</p>
                          <p className="mt-1 text-[10px] text-slate-400">{m.delta}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" className="relative border-y border-white/10 bg-[#080B1F]/55 py-20 text-white backdrop-blur-md">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#06B6D4]/30 bg-[#06B6D4]/12 px-3 py-1 text-xs font-semibold text-cyan-200 backdrop-blur-sm">
                <Workflow className="h-3.5 w-3.5" /> How NexFlow AI Works
              </span>
              <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                From Manual Chaos to Automated Operations in 4 Steps
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                Every request passes through a unified, transparent AI orchestration pipeline before
                any data changes or payments are released.
              </p>
            </div>

            <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {HOW_IT_WORKS_STEPS.map((item, idx) => (
                <GlassTiltCard
                  key={item.step}
                  tone="dark"
                  maxTilt={11}
                  showOrb
                  style={{ animationDelay: `${idx * 90}ms` }}
                  className="animate-fade-up"
                  innerClassName="p-6"
                >
                  <div className="flex w-full items-center justify-between">
                    <GlassDepthLayer depth={22}>
                      <span className="font-mono text-2xl font-extrabold gradient-text">
                        {item.step}
                      </span>
                    </GlassDepthLayer>
                    <Floating3DIcon
                      depth={34}
                      className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#2563EB]/25 via-[#7C3AED]/20 to-[#06B6D4]/25 text-cyan-300 ring-1 ring-[#06B6D4]/35"
                    >
                      {idx === 0 ? (
                        <Zap className="h-4 w-4" />
                      ) : idx === 1 ? (
                        <Cpu className="h-4 w-4" />
                      ) : idx === 2 ? (
                        <Lock className="h-4 w-4" />
                      ) : (
                        <Activity className="h-4 w-4" />
                      )}
                    </Floating3DIcon>
                  </div>
                  <GlassDepthLayer depth={24}>
                    <h3 className="mt-4 text-base font-bold text-white">{item.title}</h3>
                    <p className="mt-0.5 text-xs font-medium text-cyan-300">{item.subtitle}</p>
                  </GlassDepthLayer>
                  <GlassDepthLayer depth={12}>
                    <p className="mt-3 text-xs leading-relaxed text-slate-300">{item.detail}</p>
                  </GlassDepthLayer>
                </GlassTiltCard>
              ))}
            </div>
          </div>
        </section>

        {/* AI Models & Intelligence Stack */}
        <section id="ai-models" className="relative py-20 text-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#06B6D4]/30 bg-[#06B6D4]/12 px-3 py-1 text-xs font-semibold text-cyan-200 backdrop-blur-sm">
              <Cpu className="h-3.5 w-3.5" /> AI Architecture &amp; Models
            </span>
            <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
              5 Specialized AI Engines Working Together
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              Built with modular, offline-ready client-side intelligence so the entire demo works
              instantly without API keys — and cleanly pluggable for production LLM &amp; OCR APIs.
            </p>
          </div>

          <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {AI_MODELS.map((model, idx) => {
              const Icon = MODEL_ICONS[idx % MODEL_ICONS.length];
              return (
                <GlassTiltCard
                  key={model.id}
                  tone="dark"
                  maxTilt={11}
                  showOrb
                  style={{ animationDelay: `${idx * 80}ms` }}
                  className="animate-fade-up"
                  innerClassName="p-6"
                >
                  <div className="flex w-full items-start justify-between gap-3">
                    <Floating3DIcon
                      depth={38}
                      className={`h-11 w-11 rounded-xl ring-1 ring-inset ${model.iconBg}`}
                    >
                      <Icon className="h-5 w-5" />
                    </Floating3DIcon>
                    <GlassDepthLayer depth={28}>
                      <span className="inline-block rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-cyan-100 ring-1 ring-inset ring-white/15 backdrop-blur-sm">
                        {model.badge}
                      </span>
                    </GlassDepthLayer>
                  </div>

                  <GlassDepthLayer depth={20}>
                    <p className="mt-4 text-[11px] font-medium uppercase tracking-wider text-cyan-300">
                      {model.category}
                    </p>
                    <h3 className="mt-1 text-lg font-bold text-white">{model.name}</h3>
                  </GlassDepthLayer>

                  <GlassDepthLayer depth={12} className="flex-1">
                    <p className="mt-2 text-xs leading-relaxed text-slate-300">
                      {model.description}
                    </p>
                  </GlassDepthLayer>

                  <GlassDepthLayer depth={16}>
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {model.capabilities.map((cap) => (
                        <span
                          key={cap}
                          className="rounded-lg bg-white/[0.06] px-2 py-1 text-[10.5px] text-slate-200 ring-1 ring-inset ring-white/10"
                        >
                          {cap}
                        </span>
                      ))}
                    </div>
                  </GlassDepthLayer>

                  <GlassDepthLayer depth={18}>
                    <div className="mt-5 border-t border-white/10 pt-3 text-[11px]">
                      <p className="font-semibold text-emerald-300">{model.metrics}</p>
                      <p className="mt-0.5 text-[10px] text-slate-400">Runtime: {model.runtime}</p>
                    </div>
                  </GlassDepthLayer>
                </GlassTiltCard>
              );
            })}

            {/* CTA Card completing 3x2 grid */}
            <GlassTiltCard
              tone="dark"
              maxTilt={10}
              showOrb
              innerClassName="justify-between bg-gradient-to-br from-[#2563EB]/85 via-[#7C3AED]/85 to-[#06B6D4]/80 p-6 text-white"
            >
              <div>
                <Floating3DIcon depth={38} className="h-11 w-11 rounded-xl bg-white/15 ring-1 ring-white/25">
                  <BarChart3 className="h-6 w-6 text-white" />
                </Floating3DIcon>
                <GlassDepthLayer depth={24}>
                  <h3 className="mt-4 text-xl font-bold">See Every Model Live in Action</h3>
                </GlassDepthLayer>
                <GlassDepthLayer depth={14}>
                  <p className="mt-2 text-xs leading-relaxed text-indigo-100">
                    Test natural-language approvals, OCR duplicate quarantine, customer sentiment
                    triage, RBAC denials, and executive reporting directly inside the interactive
                    dashboard.
                  </p>
                </GlassDepthLayer>
              </div>
              <GlassDepthLayer depth={22}>
                <div className="mt-6 flex flex-col gap-2">
                  <Link
                    href="/register"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#2563EB] shadow-sm transition hover:bg-indigo-50"
                  >
                    Create Account <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    onClick={handleLaunchDemo}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#080B1F]/30 px-4 py-2 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-[#080B1F]/45"
                  >
                    Launch Demo Dashboard
                  </button>
                </div>
              </GlassDepthLayer>
            </GlassTiltCard>
          </div>
        </div>
      </section>

      {/* Security & RBAC Section */}
      <section id="security" className="relative border-t border-white/10 bg-[#080B1F]/65 py-20 text-white backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/12 px-3 py-1 text-xs font-semibold text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" /> Enterprise-Grade Guardrails
              </span>
              <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                AI That Respects Roles, Budgets &amp; Compliance
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                Unlike unchecked chatbots, NexFlow AI enforces deterministic authorization on every
                natural-language command — keeping financial and HR actions strictly gated.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-slate-200">
                {[
                  "Role-Based Access Control across Admin, Finance Manager, and Employee scopes",
                  "Automatic dual-check confirmation holds for invoices exceeding $10,000",
                  "Instant Undo support for executed AI actions with full rollback tracking",
                  "Immutable security & audit trail recording every allowed and denied request",
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {[
                {
                  role: "Admin (VP Ops)",
                  badge: "Full Access",
                  desc: "Invoices, HR leave approvals, POs, payments, reports & audit logs.",
                },
                {
                  role: "Finance Manager",
                  badge: "Finance Scope",
                  desc: "Invoices, POs, payments & analytics. HR leave approvals blocked.",
                },
                {
                  role: "Employee",
                  badge: "Self-Service",
                  desc: "Submit leave, reply to tickets & draft POs. Financial approvals blocked.",
                },
              ].map((r) => (
                <GlassTiltCard key={r.role} tone="dark" maxTilt={11} showOrb innerClassName="p-5">
                  <GlassDepthLayer depth={28}>
                    <span className="inline-block rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-cyan-200 ring-1 ring-[#06B6D4]/30">
                      {r.badge}
                    </span>
                  </GlassDepthLayer>
                  <GlassDepthLayer depth={22}>
                    <h3 className="mt-3 text-sm font-bold text-white">{r.role}</h3>
                  </GlassDepthLayer>
                  <GlassDepthLayer depth={12}>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{r.desc}</p>
                  </GlassDepthLayer>
                </GlassTiltCard>
              ))}
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
      </div>
    </div>
  );
}
