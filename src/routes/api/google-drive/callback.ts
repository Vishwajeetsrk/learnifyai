import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import {
  completeCreatorDriveOAuthFromCallback,
  resolveDriveRedirectUri,
  verifyDriveOAuthState,
} from "@/lib/creator-drive.functions";
import type { Database } from "@/integrations/supabase/types";

function extractSupabaseToken(request: Request): string {
  const cookieHeader = request.headers.get("cookie") || "";
  const cookiesMap: Record<string, string> = {};
  cookieHeader.split(";").forEach((c) => {
    const eqIndex = c.indexOf("=");
    if (eqIndex > -1) {
      cookiesMap[c.substring(0, eqIndex).trim()] = c.substring(eqIndex + 1).trim();
    }
  });

  if (cookiesMap["sb-access-token"]) return cookiesMap["sb-access-token"];
  if (cookiesMap["supabase-auth-token"]) return cookiesMap["supabase-auth-token"];
  if (cookiesMap["sb-auth-token"]) return cookiesMap["sb-auth-token"];

  const sbKey = Object.keys(cookiesMap).find(
    (k) =>
      k.startsWith("sb-") && !k.endsWith("-refresh-token") && !k.endsWith("-provider-token"),
  );
  return sbKey ? cookiesMap[sbKey] : "";
}

export const Route = createFileRoute("/api/google-drive/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const code = url.searchParams.get("code") || "";
        const stateToken = url.searchParams.get("state") || "";
        const oauthErr = url.searchParams.get("error") || "";

        const redirectWith = (path: string, params: Record<string, string>) => {
          const dest = new URL(path, url.origin);
          for (const [k, v] of Object.entries(params)) {
            dest.searchParams.set(k, v);
          }
          return Response.redirect(dest.toString(), 302);
        };

        if (oauthErr) {
          const readable =
            oauthErr === "access_denied"
              ? "Google Drive authorization was cancelled or declined."
              : oauthErr === "redirect_uri_mismatch"
                ? `Google OAuth redirect_uri_mismatch: Register ${resolveDriveRedirectUri(url.origin)} in Google Cloud Console.`
                : oauthErr;
          return redirectWith("/studio", { drive_error: readable });
        }

        const verified = await verifyDriveOAuthState(stateToken);
        if (!verified || !code) {
          return redirectWith("/studio", {
            drive_error: "Invalid or expired Google Drive authorization state.",
          });
        }

        const token = extractSupabaseToken(request);
        const SUPABASE_URL =
          process.env.SUPABASE_URL ||
          process.env.NEXT_PUBLIC_SUPABASE_URL ||
          process.env.VITE_SUPABASE_URL ||
          "";
        const SUPABASE_KEY =
          process.env.SUPABASE_PUBLISHABLE_KEY ||
          process.env.SUPABASE_ANON_KEY ||
          process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
          "";

        if (token && SUPABASE_URL && SUPABASE_KEY) {
          const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_KEY, {
            global: { headers: { Authorization: `Bearer ${token}` } },
            auth: { persistSession: false, autoRefreshToken: false },
          });
          const { data } = await supabase.auth.getUser(token);
          if (data?.user) {
            if (data.user.id !== verified.userId) {
              return redirectWith("/studio", {
                drive_error:
                  "Account mismatch: signed-in Learnify user does not match Drive connect owner.",
              });
            }
            try {
              const done = await completeCreatorDriveOAuthFromCallback({
                sessionUserId: data.user.id,
                sessionUserEmail: data.user.email,
                code,
                stateToken,
                callbackUrl: verified.redirectUri || resolveDriveRedirectUri(url.origin),
              });
              return redirectWith(done.returnTo || "/studio", {
                drive_connected: done.googleEmail,
              });
            } catch (err: any) {
              return redirectWith("/studio", {
                drive_error: err?.message || "Failed to connect Google Drive.",
              });
            }
          }
        }

        // If auth lives in browser localStorage (no cookie), pass signed code+state
        // back to authenticated /studio client where requireSupabaseAuth enforces sessionUserId === verified.userId.
        return redirectWith(verified.returnTo || "/studio", {
          drive_code: code,
          drive_state: stateToken,
        });
      },
    },
  },
});
