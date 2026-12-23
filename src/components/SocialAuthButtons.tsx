"use client";

import React, { useState } from "react";
import { Loader2 } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type OAuthProvider = "google" | "linkedin_oidc" | "facebook";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.24 1.25-.96 2.3-2.04 3l3.3 2.56c1.92-1.77 3.04-4.38 3.04-7.48 0-.72-.06-1.41-.18-2.08H12z"
      />
      <path
        fill="#34A853"
        d="M12 22c2.7 0 4.96-.9 6.61-2.43l-3.3-2.56c-.9.6-2.06.96-3.31.96-2.55 0-4.7-1.72-5.47-4.04H3.12v2.64A9.99 9.99 0 0 0 12 22z"
      />
      <path
        fill="#4A90E2"
        d="M6.53 13.93A6 6 0 0 1 6.22 12c0-.67.12-1.32.31-1.93V7.43H3.12A10 10 0 0 0 2 12c0 1.61.39 3.13 1.12 4.57l3.41-2.64z"
      />
      <path
        fill="#FBBC05"
        d="M12 6.03c1.47 0 2.79.5 3.83 1.5l2.87-2.87C16.95 3.03 14.7 2 12 2A9.99 9.99 0 0 0 3.12 7.43l3.41 2.64C7.3 7.75 9.45 6.03 12 6.03z"
      />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#0A66C2"
        d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.36V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.72V1.72C24 .77 23.2 0 22.22 0z"
      />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#1877F2"
        d="M24 12.07C24 5.41 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.79-4.7 4.53-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.5c-1.5 0-1.96.93-1.96 1.89v2.26h3.32l-.53 3.5h-2.8V24C19.62 23.1 24 18.1 24 12.07z"
      />
    </svg>
  );
}

const PROVIDERS: Array<{
  id: OAuthProvider;
  label: string;
  icon: React.ComponentType;
  hoverClass: string;
}> = [
  {
    id: "google",
    label: "Continue with Google",
    icon: GoogleIcon,
    hoverClass: "hover:border-[#2563EB]/45 hover:bg-blue-50/70 hover:shadow-[0_6px_18px_-8px_rgba(37,99,235,0.35)]",
  },
  {
    id: "linkedin_oidc",
    label: "Continue with LinkedIn",
    icon: LinkedInIcon,
    hoverClass: "hover:border-[#0A66C2]/45 hover:bg-sky-50/70 hover:shadow-[0_6px_18px_-8px_rgba(10,102,194,0.35)]",
  },
  {
    id: "facebook",
    label: "Continue with Facebook",
    icon: FacebookIcon,
    hoverClass: "hover:border-[#1877F2]/45 hover:bg-indigo-50/70 hover:shadow-[0_6px_18px_-8px_rgba(24,119,242,0.35)]",
  },
];

export function SocialAuthButtons({
  onError,
  disabled = false,
}: {
  onError: (message: string) => void;
  disabled?: boolean;
}) {
  const [loadingProvider, setLoadingProvider] = useState<OAuthProvider | null>(null);

  const handleOAuth = async (provider: OAuthProvider, label: string) => {
    onError("");
    const supabase = createSupabaseBrowserClient();

    if (!supabase) {
      onError(
        `${label} requires live Supabase OAuth configuration. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local (or VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY), enable the ${provider} provider in Supabase Dashboard -> Authentication -> Providers, and restart the app.`
      );
      return;
    }

    setLoadingProvider(provider);
    try {
      const origin = window.location.origin;
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${origin}/auth/callback?next=/dashboard`,
          queryParams:
            provider === "google" ? { access_type: "offline", prompt: "consent" } : undefined,
        },
      });
      if (error) {
        onError(`${label} failed: ${error.message}`);
        setLoadingProvider(null);
      }
      // On success Supabase redirects the browser immediately to the OAuth provider.
    } catch (e) {
      onError(e instanceof Error ? e.message : `Could not start ${label}.`);
      setLoadingProvider(null);
    }
  };

  return (
    <div>
      <div className="space-y-2.5">
        {PROVIDERS.map((p) => {
          const Icon = p.icon;
          const isBusy = loadingProvider === p.id;
          return (
            <button
              key={p.id}
              type="button"
              disabled={disabled || loadingProvider !== null}
              onClick={() => handleOAuth(p.id, p.label)}
              className={`flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200/90 bg-white/95 px-4 py-2.5 text-xs font-semibold text-slate-800 shadow-sm transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-60 ${p.hoverClass}`}
            >
              {isBusy ? (
                <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" />
              ) : (
                <Icon />
              )}
              <span>{isBusy ? "Redirecting…" : p.label}</span>
            </button>
          );
        })}
      </div>

      {/* OR Divider */}
      <div className="relative my-5 flex items-center">
        <div className="flex-grow border-t border-slate-200" />
        <span className="mx-3 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-slate-400">
          OR
        </span>
        <div className="flex-grow border-t border-slate-200" />
      </div>
    </div>
  );
}
