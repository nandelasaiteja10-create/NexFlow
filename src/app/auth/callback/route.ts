import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") || "/dashboard";
  const oauthError = searchParams.get("error_description") || searchParams.get("error");

  if (oauthError) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(oauthError)}`
    );
  }

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=missing_auth_code`);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(
        "Supabase credentials are not configured in .env.local."
      )}`
    );
  }

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(
        error?.message || "Failed to verify OAuth session."
      )}`
    );
  }

  // Ensure user_profiles row exists for this authenticated UUID
  // (Never merges based on matching email alone — strictly keyed by user.id)
  const user = data.user;
  const rawProvider = String(user.app_metadata?.provider || "email");
  const authProvider = ["email", "google", "linkedin_oidc", "facebook"].includes(rawProvider)
    ? rawProvider
    : "email";
  const meta = user.user_metadata || {};
  const fullName = String(
    meta.full_name || meta.name || user.email?.split("@")[0] || "NEXFLOW User"
  );
  const avatarUrl =
    typeof (meta.avatar_url || meta.picture) === "string"
      ? String(meta.avatar_url || meta.picture)
      : null;

  await supabase.from("user_profiles").upsert(
    {
      id: user.id,
      full_name: fullName,
      email: user.email || "",
      avatar_url: avatarUrl,
      auth_provider: authProvider,
      company: String(meta.company || "NEXFLOW Workspace"),
      department: String(meta.department || "Operations"),
      role: String(meta.role || "employee"),
    },
    { onConflict: "id", ignoreDuplicates: true }
  );

  // Only allow safe relative redirect paths
  const safeNext = next.startsWith("/") ? next : "/dashboard";
  return NextResponse.redirect(`${origin}${safeNext}`);
}
