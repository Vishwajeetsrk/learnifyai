import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ShoppingBag,
  Plus,
  Pencil,
  Trash2,
  ExternalLink,
  Download,
  Star,
  IndianRupee,
  Loader2,
  Sparkles,
  CheckCircle2,
  Wallet,
  ShieldCheck,
  Code2,
  LayoutTemplate,
  BookOpen,
  Palette,
  Wrench,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  CATEGORY_LABELS,
  PRODUCT_CATEGORIES,
  parseProductMetadata,
} from "@/lib/store-products";
import {
  deleteStoreProduct,
  listMyManageableStoreProducts,
  toggleStoreProductEnabled,
  upsertStoreProduct,
} from "@/lib/store-products.functions";

interface CreatorDigitalProductsPanelProps {
  roleLabel?: "Creator" | "Coach";
}

export function CreatorDigitalProductsPanel({
  roleLabel = "Creator",
}: CreatorDigitalProductsPanelProps) {
  const qc = useQueryClient();
  const listFn = useServerFn(listMyManageableStoreProducts);
  const upsertFn = useServerFn(upsertStoreProduct);
  const toggleFn = useServerFn(toggleStoreProductEnabled);
  const deleteFn = useServerFn(deleteStoreProduct);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    description: "",
    category: "templates",
    cost: 400,
    prime_price: 149,
    enabled: true,
    image_url: "",
    downloadUrl: "",
    demoUrl: "",
    format: "PDF / ZIP Kit",
    size: "12 MB",
    tags: "template, toolkit, career",
  });

  const productsQuery = useQuery({
    queryKey: ["my-seller-store-products"],
    queryFn: () => listFn(),
  });

  const items = productsQuery.data?.items ?? [];

  const openNew = () => {
    setEditingId(null);
    setForm({
      name: "",
      description: "",
      category: "templates",
      cost: 400,
      prime_price: 149,
      enabled: true,
      image_url: "",
      downloadUrl: "",
      demoUrl: "",
      format: "PDF / ZIP Kit",
      size: "12 MB",
      tags: "template, toolkit, career",
    });
    setDialogOpen(true);
  };

  const openEdit = (item: any) => {
    const meta = parseProductMetadata(item.perks);
    setEditingId(item.id);
    setForm({
      name: item.name || "",
      description: item.description || "",
      category: item.category || "templates",
      cost: item.cost ?? 0,
      prime_price: item.prime_price ?? 0,
      enabled: item.enabled !== false,
      image_url: item.image_url || "",
      downloadUrl: meta.downloadUrl || "",
      demoUrl: meta.demoUrl || "",
      format: meta.format || "",
      size: meta.size || "",
      tags: (item.tags || []).join(", "),
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error("Please enter a product title.");
      return;
    }
    if (!form.downloadUrl.trim()) {
      toast.error("Please provide a valid download or access link (Drive, GitHub, PDF, Notion, etc.).");
      return;
    }

    setSaving(true);
    try {
      await upsertFn({
        data: {
          id: editingId ?? undefined,
          name: form.name.trim(),
          description: form.description.trim(),
          category: form.category,
          cost: Math.max(0, Number(form.cost) || 0),
          prime_price: Math.max(0, Number(form.prime_price) || 0),
          is_prime: Number(form.prime_price) > 0,
          auto_claim: true,
          enabled: form.enabled,
          image_url: form.image_url.trim(),
          downloadUrl: form.downloadUrl.trim(),
          demoUrl: form.demoUrl.trim(),
          format: form.format.trim(),
          size: form.size.trim(),
          tags: form.tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        },
      });
      toast.success(editingId ? "Digital product updated!" : "Digital product published to Learnify Store!");
      setDialogOpen(false);
      qc.invalidateQueries({ queryKey: ["my-seller-store-products"] });
      qc.invalidateQueries({ queryKey: ["store-items-public"] });
      qc.invalidateQueries({ queryKey: ["admin-store-items"] });
    } catch (e: any) {
      toast.error(e.message || "Failed to save digital product");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (item: any) => {
    try {
      await toggleFn({ data: { id: item.id, enabled: !item.enabled } });
      toast.success(item.enabled ? "Listing paused" : "Listing live in Store");
      qc.invalidateQueries({ queryKey: ["my-seller-store-products"] });
      qc.invalidateQueries({ queryKey: ["store-items-public"] });
    } catch (e: any) {
      toast.error(e.message || "Could not update status");
    }
  };

  const handleDelete = async (item: any) => {
    if (!window.confirm(`Delete "${item.name}" from Digital Store?`)) return;
    try {
      await deleteFn({ data: { id: item.id } });
      toast.success("Product deleted");
      qc.invalidateQueries({ queryKey: ["my-seller-store-products"] });
      qc.invalidateQueries({ queryKey: ["store-items-public"] });
    } catch (e: any) {
      toast.error(e.message || "Failed to delete product");
    }
  };

  return (
    <Card className="p-5 sm:p-6 border border-[#1D4ED8]/20 bg-gradient-to-br from-[#0A1128]/[0.03] via-card to-[#00A6FB]/[0.04] space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/70">
        <div className="flex items-start gap-3">
          <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-[#0A1128] via-[#1D4ED8] to-[#00A6FB] flex items-center justify-center text-white shadow-md shadow-[#1D4ED8]/25 shrink-0">
            <ShoppingBag className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display font-bold text-lg text-foreground">
                Digital Store Assets ({roleLabel} Kits &amp; Downloads)
              </h2>
              <Badge className="bg-[#1D4ED8]/15 text-[#1D4ED8] dark:text-[#38BDF8] border-[#1D4ED8]/30 text-[10px]">
                80% Royalty Payout
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Sell downloadable ZIP kits, Notion trackers, Figma UI systems, interview cheat sheets, or starter boilerplates. Your account strictly owns &amp; manages only your listings.
            </p>
          </div>
        </div>

        <Button
          onClick={openNew}
          className="bg-[#1D4ED8] hover:bg-[#1E40AF] text-white gap-1.5 shrink-0 shadow-sm"
        >
          <Plus className="h-4 w-4" /> Add Digital Product
        </Button>
      </div>

      {/* How You Earn Visual Blueprint */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-border/80 bg-card p-3.5 flex items-start gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#38BDF8] grid place-items-center shrink-0">
            <Download className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-foreground">1. Publish Any Asset</div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Attach a Google Drive, GitHub, PDF, or Figma link with thumbnail &amp; stack tags.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-border/80 bg-card p-3.5 flex items-start gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-[#FF8A45]/15 text-[#FF8A45] grid place-items-center shrink-0">
            <IndianRupee className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-foreground">2. Flexible Pricing</div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Accept instant Wallet ₹ INR checkouts and/or XP redemptions from learners.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-[#1D4ED8]/25 bg-[#1D4ED8]/5 p-3.5 flex items-start gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-[#0A1128] text-[#00A6FB] grid place-items-center shrink-0">
            <Wallet className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-foreground">3. Keep 80% Auto-Credited</div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              80% of every ₹ Wallet purchase credits straight to your Wallet for weekly bank/UPI payout.
            </p>
          </div>
        </div>
      </div>

      {/* Product List */}
      {productsQuery.isLoading ? (
        <div className="py-10 flex items-center justify-center text-xs text-muted-foreground gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8]" /> Loading your digital products...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#1D4ED8]/30 bg-background/60 p-8 text-center space-y-2">
          <Sparkles className="h-7 w-7 text-[#00A6FB] mx-auto" />
          <h3 className="font-display font-semibold text-sm">You haven&apos;t listed any digital products yet</h3>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            Turn your notes, resume kits, design systems, or starter templates into recurring revenue on the Learnify Store.
          </p>
          <Button
            size="sm"
            onClick={openNew}
            className="mt-2 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" /> Create Your First Listing
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item: any) => {
            const meta = parseProductMetadata(item.perks);
            return (
              <Card
                key={item.id}
                className={cn(
                  "overflow-hidden border flex flex-col justify-between transition-all",
                  item.enabled ? "bg-card hover:border-[#1D4ED8]/45" : "bg-muted/30 opacity-75 border-dashed",
                )}
              >
                <div className="relative h-32 bg-gradient-to-br from-[#0A1128] via-[#1D4ED8]/80 to-[#00A6FB]/60 overflow-hidden">
                  {item.image_url ? (
                    <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-white/80 gap-1">
                      {item.category === "software" && <Code2 className="h-7 w-7" />}
                      {item.category === "templates" && <LayoutTemplate className="h-7 w-7" />}
                      {item.category === "books_guides" && <BookOpen className="h-7 w-7" />}
                      {item.category === "website_designs" && <Palette className="h-7 w-7" />}
                      {item.category === "tools" && <Wrench className="h-7 w-7" />}
                      {item.category === "cosmetics" && <Sparkles className="h-7 w-7" />}
                      <span className="text-[10px] uppercase tracking-wider font-semibold opacity-80">
                        {CATEGORY_LABELS[item.category] || item.category}
                      </span>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => handleToggle(item)}
                    className={cn(
                      "absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-bold shadow cursor-pointer",
                      item.enabled ? "bg-[#00A6FB] text-white" : "bg-slate-700 text-slate-200",
                    )}
                  >
                    {item.enabled ? "Live" : "Paused"}
                  </button>
                </div>

                <CardContent className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <h4 className="font-display font-bold text-sm line-clamp-1">{item.name}</h4>
                    {item.description && (
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{item.description}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      {meta.format && (
                        <Badge variant="outline" className="text-[10px]">
                          {meta.format}
                        </Badge>
                      )}
                      {meta.downloadUrl && (
                        <a
                          href={meta.downloadUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#1D4ED8] dark:text-[#38BDF8] hover:underline"
                        >
                          <ExternalLink className="h-3 w-3" /> Link verified
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-border/70 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      {item.prime_price > 0 && (
                        <Badge className="bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#38BDF8] border border-[#1D4ED8]/25 text-xs">
                          ₹{item.prime_price} · Earn ₹{Math.round(item.prime_price * 0.8)}
                        </Badge>
                      )}
                      {item.cost > 0 && (
                        <Badge className="bg-[#FF8A45]/12 text-[#D9601A] dark:text-[#FF8A45] text-xs">
                          <Star className="h-3 w-3 mr-0.5 fill-current" /> {item.cost} XP
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(item)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-destructive"
                        onClick={() => handleDelete(item)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Dialog open={dialogOpen} onOpenChange={(o) => !o && setDialogOpen(false)}>
        <DialogContent className="sm:max-w-xl max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-display">
              <ShoppingBag className="h-5 w-5 text-[#1D4ED8]" />
              {editingId ? "Edit Digital Product" : `Publish ${roleLabel} Digital Product`}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-1">
            <div className="space-y-1.5">
              <Label>Product Title *</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. System Design Interview Kit or React 19 UI Starter"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select
                  value={form.category}
                  onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PRODUCT_CATEGORIES.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>File Format / Stack</Label>
                <Input
                  value={form.format}
                  onChange={(e) => setForm((f) => ({ ...f, format: e.target.value }))}
                  placeholder="PDF, ZIP, Figma, Notion"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>What Buyers Receive</Label>
              <Textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Describe files included, key use-cases, and deliverables..."
              />
            </div>

            <div className="rounded-xl border border-[#1D4ED8]/25 bg-[#1D4ED8]/5 p-3.5 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8] dark:text-[#38BDF8]">
                <ShieldCheck className="h-4 w-4" /> Asset Delivery Links
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Download / Access URL *</Label>
                <Input
                  value={form.downloadUrl}
                  onChange={(e) => setForm((f) => ({ ...f, downloadUrl: e.target.value }))}
                  placeholder="https://drive.google.com/... or https://github.com/..."
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Live Demo / Preview URL</Label>
                  <Input
                    value={form.demoUrl}
                    onChange={(e) => setForm((f) => ({ ...f, demoUrl: e.target.value }))}
                    placeholder="https://..."
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Thumbnail Image URL</Label>
                  <Input
                    value={form.image_url}
                    onChange={(e) => setForm((f) => ({ ...f, image_url: e.target.value }))}
                    placeholder="https://..."
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Wallet Price (₹ INR — You keep 80%)</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.prime_price}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, prime_price: Math.max(0, Number(e.target.value) || 0) }))
                  }
                />
                {form.prime_price > 0 && (
                  <p className="text-[11px] text-[#1D4ED8] dark:text-[#38BDF8] font-medium flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Your payout per sale: ₹
                    {Math.round(form.prime_price * 0.8)} (80%)
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Optional XP Price (0 = INR Wallet only)</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.cost}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, cost: Math.max(0, Number(e.target.value) || 0) }))
                  }
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <Label className="text-xs">Publish immediately in Store</Label>
              <Switch
                checked={form.enabled}
                onCheckedChange={(v) => setForm((f) => ({ ...f, enabled: v }))}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-[#1D4ED8] hover:bg-[#1E40AF] text-white gap-1.5"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {editingId ? "Save Changes" : "Publish Product"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
