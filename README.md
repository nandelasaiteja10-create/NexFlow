# NexFlow AI — Intelligent Business Process Automation

**NexFlow AI** is an AI-powered business process automation platform built with Next.js 15, TypeScript, Tailwind CSS, and Recharts. It combines a professional public showcase, dedicated Sign Up & Login onboarding pages, an interactive Executive Overview dashboard, and a **Natural-Language AI Business Assistant** equipped with real-time RBAC guardrails, client-side invoice OCR, fuzzy duplicate detection, human-in-the-loop confirmations, undoable actions, and an immutable audit log.

> **100% Offline-Ready:** No external API keys are required. All authentication, NLP intent parsing, entity extraction, invoice OCR, duplicate detection, and state persistence run locally in the browser (`localStorage`).

## Pages & Routes

| Route | Purpose |
| --- | --- |
| `/` | Animated public **Landing Page** — Hero, interactive live preview switcher, **How NexFlow AI Works** 4-step pipeline, **5 Specialized AI Engines** architecture showcase, and Security/RBAC overview |
| `/signup` | Split-screen **Sign Up** page with password strength meter, role selection (Admin / Finance / Employee), and AI engine overview |
| `/login` | Split-screen **Log In** page with credential validation and **1-click Instant Demo Access** for all 3 RBAC roles |
| `/dashboard` | Interactive **Executive Overview** dashboard (KPIs, 3 Recharts charts, department filter, AI engine health bars, quick AI prompt bar) + **AI Assistant**, **Approvals & Flows**, **Invoices & Payments**, **People & Leave**, **Customer Support**, **Purchase Orders**, and **Reports & Audit** |

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Demo Flow

1. Start at **`/`** to showcase how NexFlow AI works and all 5 AI engines.
2. Click **Sign Up Free** (`/signup`) to create a custom workspace account — or click **Log In** (`/login`) to use **Instant Demo Access** (`Admin`, `Finance Manager`, or `Employee`).
3. Explore the **Executive Overview** dashboard (`/dashboard`) — click bars or department pills to filter live KPIs and charts, or type a command into the hero AI bar.
4. Open **AI Assistant** to run: *"What needs my approval today?"*, *"Detect duplicate invoices"*, *"Approve INV-1046"* (triggers >`$10k` confirmation guardrail), or *"Generate an executive summary report"*.
5. Test **RBAC Security**: switch to **Employee** and try *"Approve INV-1042"* to watch the guardrail block execution and record the denial in **Reports & Audit**.
6. Click **Scan Invoice OCR**, load the **Duplicate Sample**, and watch NexFlow extract fields and quarantine the duplicate invoice.
