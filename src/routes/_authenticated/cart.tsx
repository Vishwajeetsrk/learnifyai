import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { Loader2, ShoppingCart, Trash2, CreditCard, ArrowRight, Tag, Check, X } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { CartSkeleton } from "@/components/Skeletons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { getCleanBannerUrl } from "@/lib/utils";
import { getEffectiveCourseCover } from "@/components/courses/CourseCardVisual";
import { checkoutCart, getActiveCoupons, type CouponDef } from "@/lib/course.functions";
import { createRazorpayWalletOrder, verifyRazorpayWalletPayment } from "@/lib/payment.functions";
import { CelebrationOverlay } from "@/components/CelebrationOverlay";
import { PaymentLoader } from "@/components/PaymentLoader";
import { ContextualLegalNotice } from "@/components/legal/ContextualLegalNotice";
import CouponDustCheckout, { type CouponDustCoupon } from "@/components/ui/coupon-dust-checkout";

export const Route = createFileRoute("/_authenticated/cart")({
  head: () => ({ meta: [{ title: "Cart — Learnify AI" }] }),
  component: CartPage,
});

const loadRazorpay = () =>
  new Promise((resolve) => {
    if ((window as any).Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

const inr = (n: number) =>
  n === 0
    ? "Free"
    : new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
      }).format(n);

function CartPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const checkout = useServerFn(checkoutCart);
  const createOrder = useServerFn(createRazorpayWalletOrder);
  const verifyTopup = useServerFn(verifyRazorpayWalletPayment);
  const fetchCoupons = useServerFn(getActiveCoupons);
  const [paying, setPaying] = useState(false);
  const [celebration, setCelebration] = useState<{
    title: string;
    message: string;
    to: string | null;
    slug?: string;
  } | null>(null);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [legalAccepted, setLegalAccepted] = useState(false);

  const q = useQuery({
    enabled: !!user,
    queryKey: ["cart", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cart_items")
        .select(
          "id, added_at, course_id, courses:course_id (id, slug, title, cover_url, price_inr, instructor, level)",
        )
        .eq("user_id", user!.id)
        .order("added_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const items = q.data ?? [];
  const subtotal = items.reduce((s, it: any) => s + Number(it.courses?.price_inr ?? 0), 0);

  const { data: couponsData } = useQuery({
    queryKey: ["coupons"],
    queryFn: async () => {
      const r = await fetchCoupons();
      return r as Record<string, CouponDef> | undefined;
    },
    staleTime: 60_000,
  });
  const { data: studentVerified = false } = useQuery({
    enabled: !!user?.id,
    queryKey: ["cart-student-verified", user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("student_verified")
        .eq("id", user!.id)
        .maybeSingle();
      return Boolean((data as any)?.student_verified);
    },
  });
  const coupons = useMemo(() => {
    const raw = couponsData ?? {};
    const next: Record<string, CouponDef> = {};
    for (const [k, v] of Object.entries(raw)) {
      if (k === "VISH100") continue;
      if (k.startsWith("STUDENT") && !studentVerified) continue;
      next[k] = v;
    }
    return next;
  }, [couponsData, studentVerified]);

  const discount = useMemo(() => {
    if (!appliedCoupon) return 0;
    const c = coupons[appliedCoupon];
    if (!c) return 0;
    const raw = c.type === "percent" ? Math.floor((subtotal * c.value) / 100) : c.value;
    return Math.min(raw, subtotal);
  }, [appliedCoupon, subtotal, coupons]);

  const total = Math.max(0, subtotal - discount);

  const applyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    if (code === "VISH100") {
      toast.error("Promo code VISH100 is no longer active");
      return;
    }
    if (code.startsWith("STUDENT") && !studentVerified) {
      toast.error("Student discount codes require verified student status (.edu / .ac.in)");
      return;
    }
    if (!coupons[code]) {
      toast.error("Invalid coupon code");
      return;
    }
    setAppliedCoupon(code);
    toast.success(`Coupon applied: ${coupons[code].label}`);
  };

  const remove = async (id: string) => {
    await supabase.from("cart_items").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["cart"] });
  };

  const handleCheckoutSuccess = async (skipWallet?: boolean) => {
    try {
      const r = await checkout({ data: { coupon: appliedCoupon, skipWallet } });
      toast.success(`Enrolled in ${r.enrolled} course${r.enrolled === 1 ? "" : "s"}`);
      qc.invalidateQueries({ queryKey: ["cart"] });
      qc.invalidateQueries({ queryKey: ["wallet-tx"] });
      qc.invalidateQueries({ queryKey: ["wallet-balance"] });
      qc.invalidateQueries({ queryKey: ["enrollment"] });
      qc.invalidateQueries({ queryKey: ["enrollments"] });
      setCelebration({
        title: "You're enrolled!",
        message: r.slugs[0]
          ? "Opening your first lesson now…"
          : "Your learning dashboard is ready.",
        to: r.slugs[0] ? "/courses/$slug" : "/dashboard",
        slug: r.slugs[0],
      });
    } catch (e: any) {
      toast.error(e?.message ?? "Checkout failed");
    } finally {
      setPaying(false);
    }
  };

  const pay = async () => {
    if (!legalAccepted) {
      toast.error("Please accept the Terms and Cancellation & Refund Policy to continue.");
      return;
    }
    setPaying(true);
    try {
      // Free or 100%-coupon order completes directly without creating a ₹0 Razorpay order
      if (total <= 0) {
        await handleCheckoutSuccess(false);
        return;
      }

      const order = await createOrder({ data: { amountInr: total, email: user?.email } });

      const loaded = await loadRazorpay();
      if (!loaded) throw new Error("Razorpay SDK failed to load");

      const options = {
        key: order.key_id,
        amount: Math.round(total * 100),
        currency: "INR",
        name: "Learnify AI",
        description: "Course Enrollment",
        order_id: order.order_id,
        prefill: {
          email: user?.email,
          contact: "+91",
        },
        theme: { color: "#1D4ED8" },
        handler: async function (response: any) {
          try {
            await verifyTopup({
              data: {
                amountInr: total,
                method: "online",
                razorpay_order_id: order.order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              },
            });
            await handleCheckoutSuccess(true);
          } catch (e: any) {
            toast.error(e?.message ?? "Checkout verification failed");
          }
        },
        modal: {
          ondismiss: function () {
            toast.info("Payment cancelled.");
          },
        },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.on("payment.failed", function (response: any) {
        toast.error(response.error.description || "Payment failed. Please try again.");
      });
      rzp.open();
      
      return; // wait for handler
    } catch (e: any) {
      toast.error(e?.message ?? "Checkout failed");
    } finally {
      setPaying(false);
    }
  };

  return (
    <AppShell>
      {paying && <PaymentLoader label="Processing your enrollment…" />}
      <CelebrationOverlay
        show={!!celebration}
        title={celebration?.title ?? "Congratulations"}
        message={celebration?.message}
        withSound
        durationMs={1500}
        onDone={() => {
          if (celebration?.slug)
            navigate({ to: "/courses/$slug", params: { slug: celebration.slug } });
          else navigate({ to: "/dashboard" });
        }}
      />
      <div className="px-4 sm:px-6 lg:px-10 py-6 sm:py-10 max-w-5xl">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <div className="text-xs uppercase tracking-[0.3em] text-primary font-medium">
              Checkout
            </div>
            <h1 className="mt-1 text-2xl sm:text-3xl font-display font-semibold flex items-center gap-2">
              <ShoppingCart className="h-6 w-6 text-primary" /> Your Cart
              {items.length > 0 && (
                <span className="ml-1 text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-semibold">
                  {items.length}
                </span>
              )}
            </h1>
          </div>
        </div>

        {q.isLoading ? (
          <CartSkeleton />
        ) : items.length === 0 ? (
          <div className="mt-8 rounded-3xl border bg-gradient-to-br from-indigo-50 via-violet-50 to-fuchsia-50 p-12 text-center shadow-card">
            <div className="mx-auto h-16 w-16 rounded-2xl bg-white grid place-items-center shadow-card">
              <ShoppingCart className="h-8 w-8 text-primary" />
            </div>
            <p className="mt-4 font-display font-semibold text-lg">Your cart is empty</p>
            <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
              Add a course from the catalog — pay with your Learnify wallet and start learning
              instantly.
            </p>
            <Button asChild className="mt-5">
              <Link to="/courses">
                Browse courses <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-6">
            <div className="space-y-3">
              {items.map((it: any) => (
                <div key={it.id} className="rounded-xl border bg-card p-3 flex gap-3 shadow-card">
                  <div className="w-24 sm:w-32 aspect-video bg-muted rounded-lg overflow-hidden shrink-0">
                    {(() => {
                      const cover = getEffectiveCourseCover(it.courses?.slug, it.courses?.cover_url);
                      return cover ? (
                        <img
                          src={cover}
                          alt={it.courses?.title || "Course"}
                          className="w-full h-full object-cover"
                          loading="lazy"
                          decoding="async"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = "none";
                          }}
                        />
                      ) : null;
                    })()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <Link
                      to="/courses/$slug"
                      params={{ slug: it.courses?.slug }}
                      className="font-medium hover:text-primary line-clamp-2"
                    >
                      {it.courses?.title}
                    </Link>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                      <Badge variant="outline" className="text-[10px]">
                        {it.courses?.level}
                      </Badge>
                      <span>· {it.courses?.instructor}</span>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-sm font-semibold">
                        {inr(Number(it.courses?.price_inr ?? 0))}
                      </span>
                      <Button size="icon" variant="ghost" onClick={() => remove(it.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border bg-card p-5 shadow-card h-fit lg:sticky lg:top-20 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-semibold text-base">Order summary</h3>
                <Badge variant="outline" className="text-[10px] border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                  Razorpay Secured
                </Badge>
              </div>

              {/* Interactive Coupon Dust Ticket Strip & Rolling Total */}
              {Object.keys(coupons).length > 0 && (
                <CouponDustCheckout
                  coupons={Object.entries(coupons)
                    .filter(([, c]) => c.type === "percent")
                    .slice(0, 5)
                    .map(([code, c]): CouponDustCoupon => ({
                      code,
                      percent: Number(c.value) || 10,
                    }))}
                  subtotal={subtotal}
                  currency="₹"
                  hideShipping
                  hidePlaceOrder
                  onApply={(code) => {
                    if (!code) {
                      setAppliedCoupon(null);
                      setCouponInput("");
                      return;
                    }
                    setCouponInput(code);
                    setAppliedCoupon(code);
                    toast.success(`Coupon applied: ${coupons[code]?.label || code}`);
                  }}
                />
              )}

              {/* Manual Promo Code Entry (synced with tickets above) */}
              <div className="space-y-2">
                <label className="text-xs font-medium flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5 text-primary" /> Have another coupon code?
                </label>
                {appliedCoupon ? (
                  <div className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2">
                    <div className="flex items-center gap-2 text-sm">
                      <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      <span className="font-semibold text-emerald-700 dark:text-emerald-300">{appliedCoupon}</span>
                      <span className="text-xs text-emerald-600 dark:text-emerald-400">
                        · {coupons[appliedCoupon]?.label}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponInput("");
                      }}
                      className="text-emerald-700 dark:text-emerald-300 hover:opacity-80 cursor-pointer"
                      aria-label="Remove coupon"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Input
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="Enter promo code…"
                      className="h-9 text-sm uppercase"
                      onKeyDown={(e) => e.key === "Enter" && applyCoupon()}
                    />
                    <Button size="sm" variant="outline" onClick={applyCoupon}>
                      Apply
                    </Button>
                  </div>
                )}
              </div>

              {/* Payment method — Razorpay */}
              <div className="space-y-2">
                <label className="text-xs font-medium">Payment method</label>
                <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-primary shrink-0" />
                  <span>
                    Secure checkout via <strong>Razorpay</strong> (UPI, Cards, NetBanking).
                  </span>
                </div>
              </div>

              {/* Totals */}
              <div className="border-t pt-3 space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal ({items.length})</span>
                  <span>{inr(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Discount</span>
                    <span>−{inr(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between font-display text-lg font-semibold pt-1">
                  <span>Total</span>
                  <span>{inr(total)}</span>
                </div>
              </div>

              <ContextualLegalNotice
                context="checkout"
                className="pt-1"
                requireExplicitAcceptance
                onAccepted={() => setLegalAccepted(true)}
              />
              <Button
                className="w-full h-11 font-semibold bg-[#1D4ED8] hover:bg-[#1E40AF] text-white"
                onClick={pay}
                disabled={paying || items.length === 0 || !legalAccepted}
                title={
                  !legalAccepted
                    ? "Please accept the Terms and Cancellation & Refund Policy to continue"
                    : undefined
                }
              >
                {paying ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CreditCard className="h-4 w-4" />
                )}{" "}
                {total === 0 ? "Enroll Free Now" : `Pay ${inr(total)}`}
              </Button>
              {!legalAccepted && (
                <p className="text-[10px] text-amber-600 dark:text-amber-500 font-medium text-center">
                  Accept the policies above to continue to payment
                </p>
              )}
              <p className="text-[11px] text-muted-foreground">
                Free courses enroll instantly. Coupon savings applied at checkout.
              </p>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
