import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const configured = isSupabaseConfigured();
  let dbReachable = false;
  let error: string | undefined;

  if (configured) {
    try {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const { error: qErr } = await supabase.from("user_profiles").select("id").limit(1);
        if (!qErr) dbReachable = true;
        else error = qErr.message;
      }
    } catch (e) {
      error = e instanceof Error ? e.message : "Database ping failed";
    }
  }

  return NextResponse.json({
    ok: true,
    service: "NexFlow AI Backend API",
    timestamp: new Date().toISOString(),
    database: {
      provider: configured ? "supabase-postgres" : "local-sandbox",
      configured,
      reachable: dbReachable,
      error,
      hint: configured
        ? undefined
        : "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local and run supabase/schema.sql to enable live Postgres & Auth.",
    },
  });
}
