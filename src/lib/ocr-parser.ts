import { Department, Invoice, InvoiceLineItem } from "@/types/nexflow";
import { addDaysISO, stringSimilarity, todayISO } from "@/lib/utils";

export interface OcrParseResult {
  draft: Omit<Invoice, "status" | "source">;
  extractedFields: number;
  duplicateMatch?: {
    invoiceId: string;
    vendor: string;
    total: number;
    similarity: number;
    reasons: string[];
  };
  rawPreview: string;
}

const DEPARTMENTS: Department[] = [
  "Engineering",
  "Operations",
  "Marketing",
  "Sales",
  "Finance",
  "HR",
];

function parseMoney(raw: string | undefined): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/[$,\s]/g, "");
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
}

export function parseInvoiceOcr(rawText: string, existingInvoices: Invoice[]): OcrParseResult {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let extractedFields = 0;

  // Vendor: first meaningful non-header line
  const vendorCandidate =
    lines.find(
      (l) =>
        !/^(invoice|bill|receipt|date|due|po\b|total|tax|subtotal|from:)/i.test(l) &&
        !l.includes("@") &&
        l.length > 2
    ) ||
    lines.find((l) => /^vendor\s*[:\-]/i.test(l))?.replace(/^vendor\s*[:\-]\s*/i, "") ||
    "Unknown Vendor";
  const vendor = vendorCandidate.replace(/^vendor\s*[:\-]\s*/i, "").trim();
  if (vendor !== "Unknown Vendor") extractedFields++;

  // Email
  const emailMatch = rawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const vendorEmail = emailMatch ? emailMatch[0] : `billing@${vendor.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 14) || "vendor"}.com`;
  if (emailMatch) extractedFields++;

  // Invoice ID
  const invMatch = rawText.match(/(?:invoice\s*(?:#|no\.?|number|id)?|inv)\s*[:#\-]?\s*([A-Z]{2,5}-\d{3,6}(?:-[A-Z0-9]+)?|\d{4,8})/i);
  const id = invMatch ? (invMatch[1].toUpperCase().startsWith("INV") ? invMatch[1].toUpperCase() : `INV-${invMatch[1].toUpperCase()}`) : `INV-${Math.floor(2100 + Math.random() * 800)}`;
  if (invMatch) extractedFields++;

  // Dates
  const dateMatch = rawText.match(/(?:issue\s*date|invoice\s*date|date)\s*[:\-]?\s*(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})/i);
  const dueMatch = rawText.match(/due\s*date\s*[:\-]?\s*(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})/i);
  const issueDate = dateMatch ? normalizeDate(dateMatch[1]) : todayISO();
  const dueDate = dueMatch ? normalizeDate(dueMatch[1]) : addDaysISO(issueDate, 30);
  if (dateMatch) extractedFields++;
  if (dueMatch) extractedFields++;

  // PO reference
  const poMatch = rawText.match(/(?:po\s*(?:ref(?:erence)?|#|no\.?)?)\s*[:#\-]?\s*(PO-\d{3,6})/i);
  const poRef = poMatch ? poMatch[1].toUpperCase() : undefined;
  if (poRef) extractedFields++;

  // Department
  const deptMatch = rawText.match(/department\s*[:\-]?\s*(Engineering|Operations|Marketing|Sales|Finance|HR)/i);
  const detectedDept = deptMatch
    ? (DEPARTMENTS.find((d) => d.toLowerCase() === deptMatch[1].toLowerCase()) ?? "Operations")
    : inferDepartment(rawText);
  if (deptMatch) extractedFields++;

  // Amounts
  const totalMatch = rawText.match(/(?:grand\s*total|total\s*due|amount\s*due|^total)\s*[:\-]?\s*\$?\s*([\d,]+\.\d{2}|[\d,]+)/im);
  const subtotalMatch = rawText.match(/(?:subtotal|sub-total|amount)\s*[:\-]?\s*\$?\s*([\d,]+\.\d{2}|[\d,]+)/i);
  const taxMatch = rawText.match(/tax[^:\n]*[:\-]?\s*\$?\s*([\d,]+\.\d{2}|[\d,]+)/i);

  // Line items extraction
  const lineItems: InvoiceLineItem[] = [];
  for (const line of lines) {
    if (/^(subtotal|tax|total|grand|amount\s*due)/i.test(line)) continue;
    const itemMatch = line.match(/^(?:\d+[.)]\s*)?(.+?)\s{2,}\$?([\d,]+\.\d{2})(?:\s+\$?([\d,]+\.\d{2}))?$/);
    if (itemMatch) {
      const desc = itemMatch[1].trim();
      const firstPrice = parseMoney(itemMatch[2]);
      const secondPrice = itemMatch[3] ? parseMoney(itemMatch[3]) : firstPrice;
      const qty = firstPrice > 0 && secondPrice > firstPrice ? Math.max(1, Math.round(secondPrice / firstPrice)) : 1;
      lineItems.push({ description: desc, qty, unitPrice: firstPrice });
    }
  }

  let amount = parseMoney(subtotalMatch?.[1]);
  let tax = parseMoney(taxMatch?.[1]);
  let total = parseMoney(totalMatch?.[1]);

  if (!amount && lineItems.length > 0) {
    amount = lineItems.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);
  }
  if (total && !amount) {
    amount = Math.round((total / 1.08) * 100) / 100;
    tax = Math.round((total - amount) * 100) / 100;
  } else if (amount && !total) {
    tax = tax || Math.round(amount * 0.08 * 100) / 100;
    total = Math.round((amount + tax) * 100) / 100;
  } else if (!total && !amount) {
    // fallback: largest dollar value in text
    const allMoney = Array.from(rawText.matchAll(/\$\s*([\d,]+(?:\.\d{2})?)/g)).map((m) => parseMoney(m[1]));
    total = allMoney.length ? Math.max(...allMoney) : 0;
    amount = Math.round((total / 1.08) * 100) / 100;
    tax = Math.round((total - amount) * 100) / 100;
  }

  if (total > 0) extractedFields++;

  if (lineItems.length === 0 && amount > 0) {
    lineItems.push({ description: `Extracted services from ${vendor}`, qty: 1, unitPrice: amount });
  }

  // Duplicate check against existing invoices
  let duplicateMatch: OcrParseResult["duplicateMatch"];
  let bestScore = 0;
  for (const inv of existingInvoices) {
    const reasons: string[] = [];
    let score = 0;
    const vSim = stringSimilarity(inv.vendor, vendor);
    if (vSim >= 0.72) {
      score += 38 * vSim;
      reasons.push(`Vendor similarity (${Math.round(vSim * 100)}%)`);
    }
    if (total > 0 && Math.abs(inv.total - total) <= 1) {
      score += 35;
      reasons.push(`Exact total ($${total.toLocaleString()})`);
    }
    if (poRef && inv.poRef && poRef === inv.poRef) {
      score += 18;
      reasons.push(`Same PO (${poRef})`);
    }
    const dayDiff = Math.abs(
      (new Date(inv.issueDate + "T00:00:00").getTime() - new Date(issueDate + "T00:00:00").getTime()) /
        (1000 * 60 * 60 * 24)
    );
    if (dayDiff <= 7) {
      score += 9;
      reasons.push(`Issued within ${Math.round(dayDiff)}d`);
    }
    if (score >= 68 && score > bestScore) {
      bestScore = score;
      duplicateMatch = {
        invoiceId: inv.id,
        vendor: inv.vendor,
        total: inv.total,
        similarity: Math.min(99.5, Math.round(score * 10) / 10),
        reasons,
      };
    }
  }

  const ocrConfidence = Math.min(99.4, Math.max(76.5, 68 + extractedFields * 4.5));

  return {
    draft: {
      id,
      vendor,
      vendorEmail,
      department: detectedDept,
      amount,
      tax,
      total,
      issueDate,
      dueDate,
      poRef,
      ocrConfidence: Math.round(ocrConfidence * 10) / 10,
      duplicateOf: duplicateMatch?.invoiceId,
      duplicateScore: duplicateMatch?.similarity,
      aiSummary: duplicateMatch
        ? `OCR Warning: Likely duplicate of ${duplicateMatch.invoiceId} (${duplicateMatch.similarity}% match on ${duplicateMatch.reasons.join(", ")}).`
        : `Parsed ${lineItems.length} line item(s) via client-side OCR from ${vendor}. Total $${total.toLocaleString()}${poRef ? ` matched to ${poRef}` : " (no PO reference found)"}.`,
      lineItems,
    },
    extractedFields,
    duplicateMatch,
    rawPreview: rawText.slice(0, 400),
  };
}

function normalizeDate(str: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const parts = str.split("/");
  if (parts.length === 3) {
    const mm = parts[0].padStart(2, "0");
    const dd = parts[1].padStart(2, "0");
    const yyyy = parts[2].length === 2 ? `20${parts[2]}` : parts[2];
    return `${yyyy}-${mm}-${dd}`;
  }
  return todayISO();
}

function inferDepartment(text: string): Department {
  const t = text.toLowerCase();
  if (/gpu|cloud|server|api|software|laptop|macbook|security|soc\s*2|cluster/.test(t)) return "Engineering";
  if (/ad\b|campaign|design|booth|motion|creative|brand|social/.test(t)) return "Marketing";
  if (/recruit|hiring|welcome\s*kit|payroll|talent|benefits/.test(t)) return "HR";
  if (/crm|sales|lead|pipeline/.test(t)) return "Sales";
  if (/legal|counsel|audit|tax|accounting/.test(t)) return "Finance";
  return "Operations";
}
