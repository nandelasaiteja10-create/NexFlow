import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { INITIAL_STATE } from "@/data/seed";

const patchTicketSchema = z.object({
  id: z.string().min(3),
  status: z.enum(["open", "in_progress", "escalated", "resolved"]),
  lastReply: z.string().optional(),
  resolvedBy: z.string().optional(),
});

export async function GET() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ source: "local-sandbox", data: INITIAL_STATE.tickets });
  }
  const { data, error } = await supabase
    .from("support_tickets")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ source: "supabase-postgres", data });
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = patchTicketSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ source: "local-sandbox", data: parsed.data });
    }

    const { data, error } = await supabase
      .from("support_tickets")
      .update({
        status: parsed.data.status,
        last_reply: parsed.data.lastReply || null,
        resolved_by: parsed.data.resolvedBy || null,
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
