import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Compass,
  Send,
  CheckCircle2,
  Loader2,
  Camera,
  X,
  Upload,
  ShieldCheck,
  Clock,
  XCircle,
  IndianRupee,
  Lock,
  Calendar,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/_authenticated/apply-coach")({
  head: () => ({ meta: [{ title: "Apply as Coach — Learnify AI" }] }),
  component: ApplyCoachPage,
});

const RATE_PRESETS = [0, 49, 99, 199, 299, 399, 499];

function ApplyCoachPage() {
  const { user, isCoach } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({
    fullName: "",
    email: user?.email || "",
    expertise: "",
    hourlyRate: "49",
    bio: "",
    linkedinUrl: "",
    sampleVideoUrl: "",
  });

  const existingCoachApp = useQuery({
    enabled: !!user,
    queryKey: ["coach-app-status", user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("creator_applications")
        .select("*")
        .eq("user_id", user!.id)
        .ilike("motivation", "%[COACH APPLICATION]%")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      return data || null;
    },
  });

  const update = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Please select an image");
    if (file.size > 5 * 1024 * 1024) return toast.error("Image too large. Max 5MB.");
    const reader = new FileReader();
    reader.onload = (ev) => setPhotoPreview(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    try {
      let photoUrl = null;
      if (photoPreview) {
        const blob = await fetch(photoPreview).then((r) => r.blob());
        const ext = blob.type.split("/")[1] || "jpg";
        const path = `coach-photos/${user.id}-${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("media")
          .upload(path, blob, { contentType: blob.type });
        if (!upErr) {
          const { data: urlData } = supabase.storage.from("media").getPublicUrl(path);
          photoUrl = urlData?.publicUrl ?? null;
        }
      }

      const { error } = await supabase.from("creator_applications").insert({
        user_id: user.id,
        motivation: `[COACH APPLICATION] Rate: ₹${form.hourlyRate}/hr. Expertise: ${form.expertise}. Bio: ${form.bio}${photoUrl ? `. Photo: ${photoUrl}` : ""}`,
        expertise: form.expertise || null,
        portfolio_url: form.sampleVideoUrl || form.linkedinUrl || null,
        status: "pending",
      });
      if (error) throw error;
      setSubmitted(true);
      qc.invalidateQueries({ queryKey: ["coach-app-status"] });
      toast.success("Coach application submitted successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to submit application");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto px-4 py-10 space-y-6">
        {/* Coach Rules, Eligibility & Dashboard Isolation Guide */}
        <div className="rounded-2xl border bg-card/85 p-5 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display font-semibold text-base flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#FF8A45]" /> Coach Program Rules, Requirements &amp; Dashboard Isolation
            </h2>
            <Link to="/docs" className="text-xs font-semibold text-primary hover:underline">
              Read Coach Guide &rarr;
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border bg-background/70 p-3.5 space-y-1.5">
              <div className="font-semibold text-foreground flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-[#1D4ED8]" /> Coach Eligibility &amp; SLA
              </div>
              <ul className="space-y-1 text-muted-foreground">
                <li>• Verifiable real-world engineering/design/product track record</li>
                <li>• Set own availability slots (Google Meet / Zoom) &amp; honor bookings</li>
                <li>• Keep session notes &amp; student roadmaps confidential inside Learnify</li>
              </ul>
            </div>
            <div className="rounded-xl border bg-background/70 p-3.5 space-y-1.5">
              <div className="font-semibold text-foreground flex items-center gap-1.5">
                <IndianRupee className="h-3.5 w-3.5 text-emerald-600" /> Compensation &amp; Account Safety
              </div>
              <ul className="space-y-1 text-muted-foreground">
                <li>• Offer free 15m discovery calls or ₹49–₹499/hr sessions (80% split)</li>
                <li>• Isolated <strong>Coach Console (/coaching)</strong> separated from Student &amp; Creator</li>
                <li>• You can only view your own bookings &amp; availability — zero cross-access</li>
              </ul>
            </div>
          </div>
        </div>

        {(submitted || existingCoachApp.data || isCoach) ? (
          <Card className="text-center p-8">
            <CardContent className="space-y-4 pt-6">
              {isCoach || existingCoachApp.data?.status === "approved" ? (
                <>
                  <div className="mx-auto w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <h2 className="text-2xl font-bold">Coach Access Approved!</h2>
                  <p className="text-muted-foreground max-w-md mx-auto">
                    Your Coach role is active. Configure your availability, rates, and 1:1 sessions inside your isolated Coach Console.
                  </p>
                  <Button onClick={() => navigate({ to: "/coaching" })} className="mt-2">
                    Open Coach Console
                  </Button>
                </>
              ) : existingCoachApp.data?.status === "rejected" ? (
                <>
                  <div className="mx-auto w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center text-destructive">
                    <XCircle className="h-6 w-6" />
                  </div>
                  <h2 className="text-2xl font-bold">Application Not Accepted</h2>
                  <p className="text-muted-foreground max-w-md mx-auto">
                    {existingCoachApp.data?.admin_notes || "Your previous coach application wasn't approved at this time."}
                  </p>
                  <Button onClick={() => navigate({ to: "/dashboard" })} variant="outline" className="mt-2">
                    Back to Dashboard
                  </Button>
                </>
              ) : (
                <>
                  <div className="mx-auto w-12 h-12 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-500">
                    <Clock className="h-6 w-6" />
                  </div>
                  <h2 className="text-2xl font-bold">Coach Application Pending Review</h2>
                  <p className="text-muted-foreground max-w-md mx-auto">
                    Your coach application is currently under Admin review (typically 24–48 hours). You cannot submit duplicate requests while pending.
                  </p>
                  <Button onClick={() => navigate({ to: "/dashboard" })} className="mt-2">
                    Back to Dashboard
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2 text-primary">
                <Compass className="h-5 w-5" />
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Coach Program
                </span>
              </div>
              <CardTitle className="text-2xl">Apply to Become a Coach</CardTitle>
              <CardDescription>
                Share your expertise, host 1-on-1 mentorship sessions, and earn directly on Learnify
                AI.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Photo Upload */}
                <div className="flex items-center gap-4">
                  <div
                    className="relative h-20 w-20 rounded-full border-2 border-dashed border-muted-foreground/30 bg-muted/30 flex items-center justify-center cursor-pointer hover:border-primary/50 transition overflow-hidden"
                    onClick={() => photoInputRef.current?.click()}
                  >
                    {photoPreview ? (
                      <>
                        <img
                          src={photoPreview}
                          alt="Profile"
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPhotoPreview(null);
                          }}
                          className="absolute top-0 right-0 h-5 w-5 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </>
                    ) : (
                      <Camera className="h-6 w-6 text-muted-foreground/50" />
                    )}
                  </div>
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                  <div>
                    <p className="text-sm font-medium">Profile Photo</p>
                    <p className="text-xs text-muted-foreground">Optional · JPG/PNG up to 5MB</p>
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="text-xs text-primary hover:underline mt-0.5"
                    >
                      {photoPreview ? "Change photo" : "Upload photo"}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name *</Label>
                    <Input
                      id="fullName"
                      required
                      value={form.fullName}
                      onChange={(e) => update("fullName", e.target.value)}
                      placeholder="Jane Doe"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => update("email", e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="expertise">Primary Area of Expertise *</Label>
                  <Input
                    id="expertise"
                    required
                    value={form.expertise}
                    onChange={(e) => update("expertise", e.target.value)}
                    placeholder="Full-Stack Dev, System Design, AI/ML"
                  />
                </div>

                {/* Hourly Rate with presets */}
                <div className="space-y-2">
                  <Label htmlFor="hourlyRate">Hourly Rate (₹/hr) *</Label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {RATE_PRESETS.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => update("hourlyRate", String(r))}
                        className={`px-3 py-1.5 rounded-full text-xs border transition ${
                          form.hourlyRate === String(r)
                            ? "border-primary bg-primary/10 text-primary font-semibold"
                            : "border-border hover:border-primary/40 hover:bg-muted"
                        }`}
                      >
                        {r === 0 ? "Free" : `₹${r}/hr`}
                      </button>
                    ))}
                  </div>
                  <Input
                    id="hourlyRate"
                    type="number"
                    min={0}
                    max={499}
                    required
                    value={form.hourlyRate}
                    onChange={(e) => update("hourlyRate", e.target.value)}
                    placeholder="49"
                  />
                  <p className="text-[10px] text-muted-foreground">Range: Free – ₹499/hr</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="linkedinUrl">LinkedIn Profile URL</Label>
                    <Input
                      id="linkedinUrl"
                      type="url"
                      value={form.linkedinUrl}
                      onChange={(e) => update("linkedinUrl", e.target.value)}
                      placeholder="https://linkedin.com/in/username"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sampleVideoUrl">Sample Video / Portfolio</Label>
                    <Input
                      id="sampleVideoUrl"
                      type="url"
                      value={form.sampleVideoUrl}
                      onChange={(e) => update("sampleVideoUrl", e.target.value)}
                      placeholder="https://youtube.com/watch?v=..."
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bio">Tell us about your coaching background *</Label>
                  <Textarea
                    id="bio"
                    rows={4}
                    required
                    value={form.bio}
                    onChange={(e) => update("bio", e.target.value)}
                    placeholder="Briefly describe your mentorship experience and what topics you plan to cover..."
                  />
                </div>

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Send className="h-4 w-4 mr-2" />
                  )}
                  Submit Coach Application
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
