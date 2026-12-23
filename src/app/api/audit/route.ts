import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { INITIAL_STATE } from "@/data/seed";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ source: "local-sandbox", data: INITIAL_STATE.auditLog });
  }
  const { data, error } = await supabase
    .from("audit_logs")
    .select("*")
    .order("timestamp", { ascending: false })
    .limit(50);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ source: "supabase-postgres", data });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ source: "local-sandbox", data: body }, { status: 201 });
    }
    const { data: userData } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from("audit_logs")
      .insert({
        id: body.id,
        user_id: userData.user?.id || null,
        actor: body.actor,
        role: body.role,
        channel: body.channel,
        action: body.action,
        target: body.target,
        department: body.department || null,
        outcome: body.outcome,
        details: body.details || "",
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
