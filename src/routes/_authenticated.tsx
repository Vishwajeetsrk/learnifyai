import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { AppShellSkeleton } from "@/components/Skeletons";

export const Route = createFileRoute("/_authenticated")({
  component: AuthenticatedLayout,
});

// Cache whether the onboarding_progress table exists so we skip future queries
let _onboardingTableMissing = false;

function AuthenticatedLayout() {
  const { loading, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [checkingOnboarding, setCheckingOnboarding] = useState(true);
  const checkedOnboardingUserRef = useRef<string | null>(null);
  const authenticatedOnceRef = useRef(false);

  if (isAuthenticated && !loading) {
    authenticatedOnceRef.current = true;
  } else if (!loading && !isAuthenticated) {
    authenticatedOnceRef.current = false;
  }

  useEffect(() => {
    if (!loading && !isAuthenticated) navigate({ to: "/login", replace: true });
  }, [loading, isAuthenticated, navigate]);

  // Check onboarding status once per user ID (never re-runs or unmounts children on token refresh)
  const userId = user?.id ?? null;
  useEffect(() => {
    if (!userId || loading) return;
    if (checkedOnboardingUserRef.current === userId) {
      setCheckingOnboarding(false);
      return;
    }
    if (_onboardingTableMissing) {
      checkedOnboardingUserRef.current = userId;
      setCheckingOnboarding(false);
      return;
    }

    const checkOnboarding = async () => {
      try {
        const { data, error } = await supabase
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          .from("onboarding_progress" as any)
          .select("onboarding_completed, current_step")
          .eq("user_id", userId)
          .maybeSingle();

        checkedOnboardingUserRef.current = userId;

        if (error) {
          if (
            error.code === "42P01" ||
            error.message?.includes("does not exist") ||
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (error as any).status === 404
          ) {
            _onboardingTableMissing = true;
          }
          setCheckingOnboarding(false);
          return;
        }

        if (!data) {
          setCheckingOnboarding(false);
          return;
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        if (!(data as any).onboarding_completed && (data as any).current_step !== "complete") {
          const path = window.location.pathname;
          if (path !== "/onboarding" && !path.startsWith("/admin")) {
            navigate({ to: "/onboarding" as any, replace: true });
            setCheckingOnboarding(false);
            return;
          }
        }
      } catch {
        setCheckingOnboarding(false);
      }
      setCheckingOnboarding(false);
    };

    checkOnboarding();
  }, [userId, loading, navigate]);

  // Keep active page mounted once authenticated so tab switches / token refreshes never discard form drafts
  if (!authenticatedOnceRef.current && (loading || !isAuthenticated || checkingOnboarding)) {
    return <AppShellSkeleton />;
  }
  return <Outlet />;
}
