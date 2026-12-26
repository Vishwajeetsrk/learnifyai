import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  Building2,
  Palette,
  Mail,
  Globe,
  Users,
  ShieldCheck,
  Lock,
  CheckCircle2,
  Plus,
  Trash2,
  Save,
  Loader2,
  BookOpen,
  Sparkles,
  Copy,
} from "lucide-react";
import { adminContentQuery, adminContentUpsert } from "@/lib/admin-content.functions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export type EnterpriseSectionTab = "Branding" | "Email" | "Domain" | "Team";

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: "org_admin" | "instructor" | "credential_issuer" | "auditor";
  status: "active" | "invited" | "suspended";
}

interface EnterpriseConfig {
  enabled: boolean;
  organizationName: string;
  branding: {
    primaryColor: string;
    accentColor: string;
    logoUrl: string;
    portalHeadline: string;
  };
  email: {
    senderName: string;
    replyTo: string;
    verificationSubject: string;
    footerNote: string;
  };
  domain: {
    customDomain: string;
    cnameTarget: string;
    verified: boolean;
  };
  team: TeamMember[];
}

const DEFAULT_CONFIG: EnterpriseConfig = {
  enabled: false,
  organizationName: "Partner University / Enterprise",
  branding: {
    primaryColor: "#1D4ED8",
    accentColor: "#00A6FB",
    logoUrl: "/logo.png",
    portalHeadline: "Official Accredited Learning & Credential Portal",
  },
  email: {
    senderName: "Learnify AI Institutional Council",
    replyTo: "support.learnifyai@gmail.com",
    verificationSubject: "Your Accredited Credential from {{org_name}} is Ready",
    footerNote: "Issued under verified Institutional Governance & RBAC Isolation.",
  },
  domain: {
    customDomain: "",
    cnameTarget: "cname.learnifyai.in",
    verified: false,
  },
  team: [],
};

const SETTING_KEY = "enterprise_university_portal_config";

export function EnterpriseSolutionsPanel({ section }: { section: EnterpriseSectionTab }) {
  const doQuery = useServerFn(adminContentQuery);
  const doUpsert = useServerFn(adminContentUpsert);

  const [config, setConfig] = useState<EnterpriseConfig>(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState<TeamMember["role"]>("instructor");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const rows = (await doQuery({
          data: { table: "site_settings" },
        })) as any[];
        const found = rows?.find((r) => r.key === SETTING_KEY);
        if (active && found?.value) {
          const parsed = typeof found.value === "string" ? JSON.parse(found.value) : found.value;
          if (parsed && typeof parsed === "object") {
            setConfig({ ...DEFAULT_CONFIG, ...parsed });
          }
        }
      } catch {
        // use defaults cleanly
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function saveConfig(nextConfig = config) {
    setSaving(true);
    try {
      await doUpsert({
        data: {
          table: "site_settings",
          data: {
            key: SETTING_KEY,
            value: JSON.stringify(nextConfig),
            updated_at: new Date().toISOString(),
          },
          onConflict: "key",
        },
      });
      toast.success(`Enterprise ${section} settings saved cleanly`);
    } catch (e: any) {
      toast.error(e?.message || "Failed to save enterprise settings");
    } finally {
      setSaving(false);
    }
  }

  function handleAddTeamMember() {
    if (!newName.trim() || !newEmail.includes("@")) {
      return toast.error("Enter a valid member name and email.");
    }
    if (config.team.some((m) => m.email.toLowerCase() === newEmail.trim().toLowerCase())) {
      return toast.error("This team member email is already listed.");
    }
    const next: EnterpriseConfig = {
      ...config,
      team: [
        ...config.team,
        {
          id: `ent_${Date.now()}`,
          name: newName.trim(),
          email: newEmail.trim(),
          role: newRole,
          status: "invited",
        },
      ],
    };
    setConfig(next);
    setNewName("");
    setNewEmail("");
    void saveConfig(next);
  }

  function handleRemoveMember(id: string) {
    const next: EnterpriseConfig = {
      ...config,
      team: config.team.filter((m) => m.id !== id),
    };
    setConfig(next);
    void saveConfig(next);
  }

  if (loading) {
    return (
      <div className="p-8 rounded-2xl border bg-card flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading Enterprise &amp; University configuration...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Gate & Visual Onboarding Blueprint */}
      <div className="rounded-2xl border border-[#1D4ED8]/25 bg-card p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-[#1D4ED8]" />
              <h3 className="font-display font-bold text-base">
                Enterprise &amp; University Solutions ({section})
              </h3>
              <Badge variant={config.enabled ? "default" : "secondary"} className="text-[10px]">
                {config.enabled ? "Admin Enabled" : "Gated · Admin Allow Required"}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Manage institutional white-label branding, verified email dispatch, custom subdomains, course ownership boundaries, and scoped RBAC teams.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs font-semibold text-muted-foreground">Allow Enterprise Tenant</span>
            <Switch
              checked={config.enabled}
              onCheckedChange={(v) => {
                const next = { ...config, enabled: v };
                setConfig(next);
                void saveConfig(next);
              }}
            />
          </div>
        </div>

        {/* Visual Onboarding & Security Governance Guide */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5 text-xs pt-2 border-t border-border/60">
          {[
            {
              icon: ShieldCheck,
              title: "1. Admin Allow Gate",
              desc: "Super Admin enables institution quota & approves verified domain ownership.",
            },
            {
              icon: Palette,
              title: "2. Isolated Brand & Mail",
              desc: "Custom logo, colors & Reply-To apply only inside that organization's certificates.",
            },
            {
              icon: BookOpen,
              title: "3. Course & Cohort Scope",
              desc: "Instructors only manage their own tenant cohorts — zero cross-account leakage.",
            },
            {
              icon: Lock,
              title: "4. Role-Based Governance",
              desc: "Least-privilege RBAC (Org Admin, Instructor, Issuer, Auditor) with audit trail.",
            },
          ].map((step) => (
            <div key={step.title} className="rounded-xl border bg-muted/30 p-3 space-y-1">
              <div className="font-semibold flex items-center gap-1.5 text-foreground">
                <step.icon className="h-3.5 w-3.5 text-[#1D4ED8] shrink-0" />
                <span>{step.title}</span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Section 1: BRANDING */}
      {section === "Branding" && (
        <div className="rounded-2xl border bg-card p-5 space-y-4 shadow-sm">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Institution / Organization Name</Label>
              <Input
                value={config.organizationName}
                onChange={(e) => setConfig({ ...config, organizationName: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Portal Headline</Label>
              <Input
                value={config.branding.portalHeadline}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    branding: { ...config.branding, portalHeadline: e.target.value },
                  })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Primary Brand Color</Label>
              <div className="flex gap-2">
                <input
                  type="color"
                  value={config.branding.primaryColor}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      branding: { ...config.branding, primaryColor: e.target.value },
                    })
                  }
                  className="h-9 w-11 rounded border cursor-pointer"
                />
                <Input
                  value={config.branding.primaryColor}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      branding: { ...config.branding, primaryColor: e.target.value },
                    })
                  }
                  className="font-mono text-xs"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Accent Color &amp; Logo URL</Label>
              <div className="flex gap-2">
                <input
                  type="color"
                  value={config.branding.accentColor}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      branding: { ...config.branding, accentColor: e.target.value },
                    })
                  }
                  className="h-9 w-11 rounded border cursor-pointer"
                />
                <Input
                  value={config.branding.logoUrl}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      branding: { ...config.branding, logoUrl: e.target.value },
                    })
                  }
                  placeholder="/logo.png or https://..."
                  className="font-mono text-xs"
                />
              </div>
            </div>
          </div>

          {/* Live Branded Portal Preview */}
          <div
            className="rounded-xl p-4 text-white flex flex-wrap items-center justify-between gap-3"
            style={{
              background: `linear-gradient(120deg, #0A1128 0%, ${config.branding.primaryColor} 65%, ${config.branding.accentColor} 100%)`,
            }}
          >
            <div className="flex items-center gap-3">
              {config.branding.logoUrl && (
                <img
                  src={config.branding.logoUrl}
                  alt={config.organizationName}
                  className="h-9 w-9 rounded-lg bg-white/95 p-1 object-contain"
                />
              )}
              <div>
                <div className="font-display font-bold text-sm">{config.organizationName}</div>
                <div className="text-[11px] opacity-85">{config.branding.portalHeadline}</div>
              </div>
            </div>
            <Badge className="bg-white/20 text-white border-0 text-[10px]">
              <Sparkles className="h-3 w-3 mr-1" /> Live Header Preview
            </Badge>
          </div>
        </div>
      )}

      {/* Section 2: EMAIL */}
      {section === "Email" && (
        <div className="rounded-2xl border bg-card p-5 space-y-4 shadow-sm">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Sender Display Name</Label>
              <Input
                value={config.email.senderName}
                onChange={(e) =>
                  setConfig({ ...config, email: { ...config.email, senderName: e.target.value } })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Verified Reply-To Email</Label>
              <Input
                type="email"
                value={config.email.replyTo}
                onChange={(e) =>
                  setConfig({ ...config, email: { ...config.email, replyTo: e.target.value } })
                }
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label className="text-xs">Credential Dispatch Subject Template</Label>
              <Input
                value={config.email.verificationSubject}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    email: { ...config.email, verificationSubject: e.target.value },
                  })
                }
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label className="text-xs">Governance Footer Notice</Label>
              <Input
                value={config.email.footerNote}
                onChange={(e) =>
                  setConfig({ ...config, email: { ...config.email, footerNote: e.target.value } })
                }
              />
            </div>
          </div>
        </div>
      )}

      {/* Section 3: DOMAIN */}
      {section === "Domain" && (
        <div className="rounded-2xl border bg-card p-5 space-y-4 shadow-sm">
          <div className="grid sm:grid-cols-2 gap-4 items-end">
            <div className="space-y-1.5">
              <Label className="text-xs">Custom Verification Subdomain</Label>
              <Input
                value={config.domain.customDomain}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    domain: { ...config.domain, customDomain: e.target.value.trim(), verified: false },
                  })
                }
                placeholder="certs.university.edu"
                className="font-mono text-xs"
              />
            </div>
            <div className="flex items-center gap-2 pb-1">
              <Badge variant={config.domain.verified ? "default" : "outline"} className="text-xs">
                {config.domain.verified ? "DNS Verified" : "Pending DNS CNAME"}
              </Badge>
            </div>
          </div>

          <div className="rounded-xl border bg-muted/40 p-3.5 text-xs space-y-1.5">
            <div className="font-semibold text-foreground flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5 text-[#1D4ED8]" /> Required DNS Record for University IT
            </div>
            <div className="font-mono text-[11px] bg-background border rounded p-2 flex items-center justify-between gap-2">
              <span>
                CNAME · {config.domain.customDomain || "certs.yourorg.edu"} &rarr; {config.domain.cnameTarget}
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(config.domain.cnameTarget);
                  toast.success("CNAME target copied");
                }}
                className="text-primary hover:underline inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Copy className="h-3 w-3" /> Copy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Section 4: TEAM */}
      {section === "Team" && (
        <div className="rounded-2xl border bg-card p-5 space-y-4 shadow-sm">
          <div className="grid sm:grid-cols-[1fr_1fr_auto_auto] gap-2 items-end">
            <div className="space-y-1">
              <Label className="text-xs">Staff Member Name</Label>
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Dr. Ananya Rao"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Institutional Email</Label>
              <Input
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="ananya@university.edu"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Scoped Role</Label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as TeamMember["role"])}
                className="h-9 rounded-md border bg-background px-2.5 text-xs"
              >
                <option value="org_admin">Org Admin</option>
                <option value="instructor">Instructor (Own Courses)</option>
                <option value="credential_issuer">Credential Issuer</option>
                <option value="auditor">Read-Only Auditor</option>
              </select>
            </div>
            <Button type="button" size="sm" onClick={handleAddTeamMember} className="h-9 gap-1">
              <Plus className="h-3.5 w-3.5" /> Add
            </Button>
          </div>

          {config.team.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-4 border border-dashed rounded-xl">
              No institutional team members added yet. Invited staff operate strictly within this organization&apos;s boundary.
            </p>
          ) : (
            <div className="space-y-2">
              {config.team.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border bg-background p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-foreground">{m.name}</div>
                    <div className="text-muted-foreground">{m.email}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-[10px] uppercase">
                      {m.role.replace("_", " ")}
                    </Badge>
                    <Badge variant="secondary" className="text-[10px] capitalize">
                      {m.status}
                    </Badge>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-destructive"
                      onClick={() => handleRemoveMember(m.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex justify-end">
        <Button
          type="button"
          onClick={() => saveConfig()}
          disabled={saving}
          className="bg-[#1D4ED8] hover:bg-[#1E40AF] text-white gap-1.5"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save {section} Configuration
        </Button>
      </div>
    </div>
  );
}
