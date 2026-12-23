import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { INITIAL_STATE } from "@/data/seed";

const createInvoiceSchema = z.object({
  id: z.string().min(3),
  vendor: z.string().min(2),
  vendorEmail: z.string().email().optional().or(z.literal("")),
  department: z.enum(["Engineering", "Operations", "Marketing", "Sales", "Finance", "HR"]),
  amount: z.number().nonnegative(),
  tax: z.number().nonnegative(),
  total: z.number().positive(),
  issueDate: z.string().min(8),
  dueDate: z.string().min(8),
  status: z.enum(["pending", "approved", "paid", "flagged", "rejected", "overdue"]).default("pending"),
  poRef: z.string().optional(),
  ocrConfidence: z.number().min(0).max(100).default(95),
  duplicateOf: z.string().optional(),
  duplicateScore: z.number().optional(),
  aiSummary: z.string().default(""),
  lineItems: z.array(z.object({ description: z.string(), qty: z.number(), unitPrice: z.number() })).default([]),
  source: z.enum(["ocr_upload", "email_ingest", "manual", "ai_assistant"]).default("manual"),
});

const patchInvoiceSchema = z.object({
  id: z.string().min(3),
  status: z.enum(["pending", "approved", "paid", "flagged", "rejected", "overdue"]),
  approvedBy: z.string().optional(),
  paidDate: z.string().optional(),
});

export async function GET() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ source: "local-sandbox", data: INITIAL_STATE.invoices });
  }
  const { data, error } = await supabase
    .from("invoices")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ source: "supabase-postgres", data });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createInvoiceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid invoice payload", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({
        source: "local-sandbox",
        data: parsed.data,
        message: "Validated on API; configure Supabase env vars to persist to Postgres.",
      });
    }

    const { data: userData } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from("invoices")
      .insert({
        id: parsed.data.id,
        user_id: userData.user?.id || null,
        vendor: parsed.data.vendor,
        vendor_email: parsed.data.vendorEmail || "",
        department: parsed.data.department,
        amount: parsed.data.amount,
        tax: parsed.data.tax,
        total: parsed.data.total,
        issue_date: parsed.data.issueDate,
        due_date: parsed.data.dueDate,
        status: parsed.data.status,
        po_ref: parsed.data.poRef || null,
        ocr_confidence: parsed.data.ocrConfidence,
        duplicate_of: parsed.data.duplicateOf || null,
        duplicate_score: parsed.data.duplicateScore || null,
        ai_summary: parsed.data.aiSummary,
        line_items: parsed.data.lineItems,
        source: parsed.data.source,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ source: "supabase-postgres", data }, { status: 201 });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Bad request" },
      { status: 400 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = patchInvoiceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid update payload", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ source: "local-sandbox", data: parsed.data });
    }

    const { data, error } = await supabase
      .from("invoices")
      .update({
        status: parsed.data.status,
        approved_by: parsed.data.approvedBy || null,
        paid_date: parsed.data.paidDate || null,
      })
      .eq("id", parsed.data.id)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ source: "supabase-postgres", data });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Bad request" },
      { status: 400 }
    );
  }
}
