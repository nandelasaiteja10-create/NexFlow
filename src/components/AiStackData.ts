export interface AiModelCard {
  id: string;
  name: string;
  category: string;
  badge: string;
  description: string;
  metrics: string;
  capabilities: string[];
  accent: string;
  iconBg: string;
  runtime: string;
}

export const AI_MODELS: AiModelCard[] = [
  {
    id: "llm-agent",
    name: "Intent & Action LLM Agent",
    category: "Large Language Model + Tool Router",
    badge: "Core Orchestrator",
    description:
      "Understands natural-language business commands, extracts entities (IDs, vendors, dates, amounts, departments), enforces RBAC permissions, and routes safe structured actions across all departments.",
    metrics: "98.2% intent accuracy · Sub-400ms routing",
    capabilities: ["Natural-language commands", "Entity & threshold parsing", "Undoable tool execution"],
    accent: "from-indigo-500 to-violet-600",
    iconBg: "bg-indigo-500/15 text-indigo-300 ring-indigo-400/30",
    runtime: "Local NLP Engine (LLM-ready pluggable API)",
  },
  {
    id: "ocr-vision",
    name: "OCR Document Extraction",
    category: "Optical Character Recognition",
    badge: "Document AI",
    description:
      "Automatically parses unstructured invoices, bills, and receipts into clean structured JSON — extracting vendor, invoice number, PO references, line items, taxes, dates, and totals with confidence scores.",
    metrics: "97.8% avg field confidence",
    capabilities: ["Line-item & tax parsing", "PO reference linking", "Department auto-tagging"],
    accent: "from-cyan-500 to-sky-600",
    iconBg: "bg-cyan-500/15 text-cyan-300 ring-cyan-400/30",
    runtime: "Heuristic Regex + Layout Parser (Client-side)",
  },
  {
    id: "ml-dedup",
    name: "ML Duplicate & Anomaly Guard",
    category: "Machine Learning Similarity Engine",
    badge: "Fraud Prevention",
    description:
      "Scores every incoming invoice against the historical ledger using weighted Levenshtein string similarity, amount equality, PO matching, and issue-date proximity to stop accidental double billing.",
    metrics: "99.5% duplicate catch rate",
    capabilities: ["Fuzzy vendor matching", "Date-window scoring", "Automatic payment hold"],
    accent: "from-rose-500 to-pink-600",
    iconBg: "bg-rose-500/15 text-rose-300 ring-rose-400/30",
    runtime: "Weighted Fuzzy Distance Algorithm",
  },
  {
    id: "nlp-support",
    name: "NLP Sentiment & Triage Model",
    category: "Natural Language Processing",
    badge: "Customer AI",
    description:
      "Classifies incoming customer queries by category, urgency, and emotional sentiment (Positive / Neutral / Frustrated), monitors SLA timers, and generates context-aware draft replies for one-click sending.",
    metrics: "60% faster SLA resolution",
    capabilities: ["Sentiment classification", "Urgent SLA escalation", "Smart reply drafting"],
    accent: "from-emerald-500 to-teal-600",
    iconBg: "bg-emerald-500/15 text-emerald-300 ring-emerald-400/30",
    runtime: "Deterministic NLP Classifier + Templates",
  },
  {
    id: "workflow-rbac",
    name: "Policy & RBAC Decision Engine",
    category: "Rule-Based AI Governance",
    badge: "Security Layer",
    description:
      "Evaluates every human and AI-initiated action against live Role-Based Access Control matrices, >$10,000 dual-check financial thresholds, team leave overlap checks, and immutable audit logging.",
    metrics: "100% action traceability",
    capabilities: ["Admin / Finance / Employee scopes", "Human-in-the-loop holds", "Immutable audit trail"],
    accent: "from-amber-500 to-orange-600",
    iconBg: "bg-amber-500/15 text-amber-300 ring-amber-400/30",
    runtime: "Zero-trust RBAC Middleware",
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Ingest & Understand",
    subtitle: "Natural language, invoices, emails & tickets",
    detail:
      "Employees submit commands via chat or voice, upload invoices/receipts to OCR, or receive customer support tickets — all flowing into one centralized hub.",
  },
  {
    step: "02",
    title: "Analyze & Detect",
    subtitle: "Multi-model AI inspection in milliseconds",
    detail:
      "OCR extracts structured line items, ML detects fuzzy duplicate invoices, NLP scores customer sentiment & SLA risk, and HR intelligence checks team leave overlaps.",
  },
  {
    step: "03",
    title: "Verify Authorization",
    subtitle: "RBAC guardrails & >$10k safety holds",
    detail:
      "Before executing any write action, NexFlow checks the user's role permissions and policy thresholds — pausing high-value or flagged items for explicit confirmation.",
  },
  {
    step: "04",
    title: "Execute & Audit",
    subtitle: "One-click automation with instant undo",
    detail:
      "Approved actions update live ledgers, charts, payment queues, and KPIs simultaneously while writing every event (and blocked attempt) to an immutable audit log.",
  },
];
