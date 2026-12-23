import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { DuplicatePair, Invoice } from "@/types/nexflow";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function nowTimeLabel(): string {
  const d = new Date();
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function nowTimestamp(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

export function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function addDaysISO(base: string, days: number): string {
  const d = new Date(base + "T00:00:00");
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function downloadTextFile(filename: string, content: string, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function stringSimilarity(a: string, b: string): number {
  const s1 = a.toLowerCase().trim();
  const s2 = b.toLowerCase().trim();
  if (s1 === s2) return 1;
  if (!s1.length || !s2.length) return 0;

  const matrix: number[][] = Array.from({ length: s1.length + 1 }, () =>
    Array(s2.length + 1).fill(0)
  );
  for (let i = 0; i <= s1.length; i++) matrix[i][0] = i;
  for (let j = 0; j <= s2.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= s1.length; i++) {
    for (let j = 1; j <= s2.length; j++) {
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }
  const maxLen = Math.max(s1.length, s2.length);
  return Math.max(0, (maxLen - matrix[s1.length][s2.length]) / maxLen);
}

export function detectDuplicates(invoices: Invoice[]): DuplicatePair[] {
  const pairs: DuplicatePair[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < invoices.length; i++) {
    for (let j = i + 1; j < invoices.length; j++) {
      const a = invoices[i];
      const b = invoices[j];
      const key = `${a.id}-${b.id}`;
      if (seen.has(key)) continue;

      const matchedFields: string[] = [];
      let score = 0;

      const vendorSim = stringSimilarity(a.vendor, b.vendor);
      if (vendorSim >= 0.78) {
        score += 38 * vendorSim;
        matchedFields.push("Vendor");
      }

      if (Math.abs(a.total - b.total) <= 1) {
        score += 35;
        matchedFields.push("Total Amount");
      } else if (Math.abs(a.total - b.total) / Math.max(a.total, 1) < 0.02) {
        score += 22;
        matchedFields.push("Near-Equal Amount");
      }

      if (a.poRef && b.poRef && a.poRef.toLowerCase() === b.poRef.toLowerCase()) {
        score += 18;
        matchedFields.push(`PO Ref (${a.poRef})`);
      }

      const d1 = new Date(a.issueDate + "T00:00:00").getTime();
      const d2 = new Date(b.issueDate + "T00:00:00").getTime();
      const dayDiff = Math.abs(d1 - d2) / (1000 * 60 * 60 * 24);
      if (dayDiff <= 5) {
        score += 9;
        matchedFields.push("Issue Date Window");
      }

      if (score >= 70) {
        seen.add(key);
        const primary = a.id < b.id ? a : b;
        const duplicate = a.id < b.id ? b : a;
        pairs.push({
          primary,
          duplicate,
          similarity: Math.min(99.6, Math.round(score * 10) / 10),
          matchedFields,
        });
      }
    }
  }
  return pairs.sort((x, y) => y.similarity - x.similarity);
}

export function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}
