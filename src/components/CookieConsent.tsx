import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Link } from "@tanstack/react-router";
import { motion, AnimatePresence } from "framer-motion";
import { Cookie, ShieldCheck, SlidersHorizontal, Settings as SettingsIcon } from "lucide-react";

export const COOKIE_CONSENT_KEY = "learnify_cookie_consent";

export function applyGtagConsent(granted: boolean) {
  try {
    localStorage.setItem(COOKIE_CONSENT_KEY, granted ? "accepted" : "rejected");
    if (typeof window !== "undefined" && typeof (window as any).gtag === "function") {
      (window as any).gtag("consent", "update", {
        ad_storage: granted ? "granted" : "denied",
        ad_user_data: granted ? "granted" : "denied",
        ad_personalization: granted ? "granted" : "denied",
        analytics_storage: granted ? "granted" : "denied",
      });
    }
    window.dispatchEvent(new CustomEvent("learnify-cookie-consent-changed", { detail: granted ? "accepted" : "rejected" }));
  } catch {
    // ignore storage errors
  }
}

export function CookieConsent() {
  const [visible, setVisible] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(COOKIE_CONSENT_KEY);
      if (!saved) {
        setVisible(true);
      } else {
        setAnalyticsEnabled(saved === "accepted");
      }
    } catch {
      setVisible(true);
    }
  }, []);

  const acceptAll = () => {
    applyGtagConsent(true);
    setVisible(false);
  };

  const rejectNonEssential = () => {
    applyGtagConsent(false);
    setVisible(false);
  };

  const saveCustom = () => {
    applyGtagConsent(analyticsEnabled);
    setVisible(false);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="fixed bottom-0 inset-x-0 z-50 p-3 sm:p-6 pointer-events-none"
        >
          <div className="mx-auto max-w-2xl rounded-2xl border border-[#1D4ED8]/25 bg-card/95 backdrop-blur-xl shadow-2xl p-4 sm:p-6 pointer-events-auto">
            <div className="flex items-start gap-3.5 sm:gap-4">
              <div className="shrink-0 h-10 w-10 rounded-xl bg-[#1D4ED8]/10 border border-[#1D4ED8]/20 grid place-items-center">
                <Cookie className="h-5 w-5 text-[#1D4ED8] dark:text-[#00A6FB]" />
              </div>
              <div className="flex-1 min-w-0 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-sm sm:text-base">
                    We value your privacy
                  </h3>
                  <Badge variant="outline" className="text-[10px] border-emerald-500/30 text-emerald-600 dark:text-emerald-400">
                    <ShieldCheck className="h-3 w-3 mr-1" /> DPDP Act 2023 Compliant
                  </Badge>
                </div>

                <p className="text-xs text-muted-foreground leading-relaxed">
                  We use essential session cookies for login security and optional analytics cookies to improve course speed and site experience. Manage your preferences anytime in{" "}
                  <Link to="/settings" className="text-primary underline underline-offset-2 font-medium">
                    Settings
                  </Link>
                  .
                </p>

                {showPrefs && (
                  <div className="rounded-xl border bg-muted/40 p-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-foreground">Strictly Necessary Cookies</div>
                        <div className="text-[11px] text-muted-foreground">Authentication session, CSRF protection &amp; Razorpay checkout</div>
                      </div>
                      <Badge variant="secondary" className="text-[10px]">Always On</Badge>
                    </div>
                    <div className="border-t pt-2 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-foreground">Analytics Telemetry</div>
                        <div className="text-[11px] text-muted-foreground">Page latency &amp; product usage metrics (off unless accepted)</div>
                      </div>
                      <Switch
                        checked={analyticsEnabled}
                        onCheckedChange={setAnalyticsEnabled}
                        aria-label="Toggle analytics cookies"
                      />
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button
                    size="sm"
                    onClick={acceptAll}
                    className="rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs"
                  >
                    Accept all
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={rejectNonEssential}
                    className="rounded-full text-xs"
                  >
                    Reject non-essential
                  </Button>
                  {showPrefs ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={saveCustom}
                      className="rounded-full text-xs"
                    >
                      Save preferences
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setShowPrefs(true)}
                      className="rounded-full text-xs gap-1"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" /> Preferences
                    </Button>
                  )}
                  <div className="flex items-center gap-3 ml-auto text-xs">
                    <Link
                      to="/privacy"
                      className="text-muted-foreground hover:text-foreground underline underline-offset-2"
                    >
                      Privacy policy
                    </Link>
                    <Link
                      to="/legal"
                      className="text-muted-foreground hover:text-foreground underline underline-offset-2"
                    >
                      Legal Center
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
