import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Plus, Ticket, Loader2, Copy, Trash2, Pencil, Lock, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useServerFn } from "@tanstack/react-start";
import { adminContentQuery, adminContentUpsert } from "@/lib/admin-content.functions";
import { useAuth } from "@/hooks/use-auth";

const FOUNDER_EMAIL = "vishwajeetsrk@gmail.com";

export default function CouponManager() {
  const { user } = useAuth();
  const isFounder = (user?.email || "").trim().toLowerCase() === FOUNDER_EMAIL;
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newCoupon, setNewCoupon] = useState({
    id: "",
    code: "",
    discount_percent: 20,
    max_uses: 100,
    current_uses: 0,
    active: true,
    student_only: false,
  });
  const doQuery = useServerFn(adminContentQuery);
  const doUpsert = useServerFn(adminContentUpsert);

  const { data: sectionData, isLoading } = useQuery({
    queryKey: ["admin-coupons-section"],
    queryFn: async () => {
      const res = await doQuery({
        data: { table: "wcms_sections", orderBy: "key", ascending: true },
      });
      const section = (res as any[])?.find((s) => s.key === "global_coupons");
      return section || { content: { coupons: [] } };
    },
  });

  const coupons = ((sectionData?.content?.coupons || []) as any[]).filter(
    (c) => String(c.code || "").trim().toUpperCase() !== "VISH100",
  );

  const saveMut = useMutation({
    mutationFn: async (updatedCoupons: any[]) => {
      const cleaned = updatedCoupons.filter(
        (c) => String(c.code || "").trim().toUpperCase() !== "VISH100",
      );
      await doUpsert({
        data: {
          table: "wcms_sections" as any,
          data: {
            key: "global_coupons",
            name: "Global Coupons",
            block_type: "custom",
            content: { coupons: cleaned },
          },
          onConflict: "key",
        },
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-coupons-section"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const handleSave = () => {
    const code = newCoupon.code.trim().toUpperCase();
    if (!code) return toast.error("Coupon code required");
    if (code === "VISH100") return toast.error("VISH100 is permanently retired and blocked.");
    if (code.startsWith("STUDENT") && !isFounder) {
      return toast.error(`Only ${FOUNDER_EMAIL} can create or edit ${code}.`);
    }
    const payload = {
      ...newCoupon,
      code,
      discount_percent: Math.min(99, Math.max(1, Number(newCoupon.discount_percent) || 10)),
      student_only: code.startsWith("STUDENT") || Boolean(newCoupon.student_only),
    };
    const updated = editingId
      ? coupons.map((c) => (c.id === editingId ? { ...c, ...payload, id: editingId } : c))
      : [{ ...payload, id: crypto.randomUUID?.() || Math.random().toString() }, ...coupons];

    saveMut.mutate(updated, {
      onSuccess: () => {
        toast.success(editingId ? "Coupon updated!" : "Coupon created!");
        setOpen(false);
        setEditingId(null);
        setNewCoupon({
          id: "",
          code: "",
          discount_percent: 20,
          max_uses: 100,
          current_uses: 0,
          active: true,
          student_only: false,
        });
      },
    });
  };

  const handleEdit = (c: any) => {
    const code = String(c.code || "").toUpperCase();
    if (code.startsWith("STUDENT") && !isFounder) {
      return toast.error(`Only ${FOUNDER_EMAIL} can edit ${code}.`);
    }
    setEditingId(c.id);
    setNewCoupon({
      id: c.id,
      code,
      discount_percent: Number(c.discount_percent || 20),
      max_uses: Number(c.max_uses || 100),
      current_uses: Number(c.current_uses || 0),
      active: c.active !== false,
      student_only: Boolean(c.student_only || code.startsWith("STUDENT")),
    });
    setOpen(true);
  };

  const handleToggleActive = (c: any) => {
    const code = String(c.code || "").toUpperCase();
    if (code.startsWith("STUDENT") && !isFounder) {
      return toast.error(`Only ${FOUNDER_EMAIL} can modify ${code}.`);
    }
    const updated = coupons.map((row) =>
      row.id === c.id ? { ...row, active: row.active === false } : row,
    );
    saveMut.mutate(updated, {
      onSuccess: () => toast.success(c.active === false ? "Coupon activated" : "Coupon paused"),
    });
  };

  const handleDelete = (c: any) => {
    const code = String(c.code || "").toUpperCase();
    if (code.startsWith("STUDENT") && !isFounder) {
      return toast.error(`Only ${FOUNDER_EMAIL} can delete ${code}.`);
    }
    const updated = coupons.filter((item) => item.id !== c.id);
    saveMut.mutate(updated, {
      onSuccess: () => toast.success("Coupon deleted!"),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Creator Coupons</h2>
          <p className="text-sm text-muted-foreground">
            Manage discount codes for courses. Student promos require founder control ({FOUNDER_EMAIL}).
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingId(null);
            setNewCoupon({
              id: "",
              code: "",
              discount_percent: 20,
              max_uses: 100,
              current_uses: 0,
              active: true,
              student_only: false,
            });
            setOpen(true);
          }}
          className="cursor-pointer"
        >
          <Plus className="h-4 w-4 mr-2" />
          Create Coupon
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : coupons.length === 0 ? (
        <div className="text-center py-12 border border-dashed rounded-xl bg-card/50">
          <Ticket className="h-8 w-8 mx-auto text-muted-foreground mb-3 opacity-50" />
          <p className="text-sm font-medium">No creator coupons generated yet.</p>
          <p className="text-xs text-muted-foreground mt-1">
            Use &ldquo;Create Coupon&rdquo; to publish discount codes for your courses.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {coupons.map((c: any) => {
            const code = String(c.code || "").toUpperCase();
            const isFounderLocked = code.startsWith("STUDENT") && !isFounder;
            const isActive = c.active !== false;
            return (
              <div
                key={c.id}
                className="p-4 rounded-xl border border-border bg-card shadow-sm flex flex-col gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-lg font-bold text-primary tracking-wider truncate">
                      {code}
                    </span>
                    {code.startsWith("STUDENT") && (
                      <Badge variant="outline" className="text-[10px] border-amber-500/30 text-amber-600 dark:text-amber-400">
                        <Lock className="h-2.5 w-2.5 mr-1" /> Student
                      </Badge>
                    )}
                  </div>
                  <span className="text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2 py-1 rounded-md shrink-0">
                    {c.discount_percent}% OFF
                  </span>
                </div>
                <div className="text-xs text-muted-foreground flex items-center justify-between">
                  <span>
                    Uses: {c.current_uses || 0} / {c.max_uses}
                  </span>
                  <button
                    type="button"
                    disabled={isFounderLocked || saveMut.isPending}
                    onClick={() => handleToggleActive(c)}
                    className="cursor-pointer disabled:opacity-50"
                  >
                    <Badge variant={isActive ? "default" : "secondary"} className="text-[10px]">
                      {isActive ? "Active" : "Paused"}
                    </Badge>
                  </button>
                </div>
                <div className="flex items-center gap-2 mt-1 pt-2 border-t border-border">
                  <Button
                    variant="secondary"
                    size="sm"
                    className="flex-1 text-xs cursor-pointer"
                    onClick={() => {
                      navigator.clipboard.writeText(code);
                      toast.success("Code copied!");
                    }}
                  >
                    <Copy className="h-3 w-3 mr-1.5" /> Copy
                  </Button>
                  {!isFounderLocked && (
                    <>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 cursor-pointer"
                        onClick={() => handleEdit(c)}
                        disabled={saveMut.isPending}
                        title="Edit coupon"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="destructive"
                        size="icon"
                        className="h-8 w-8 cursor-pointer"
                        onClick={() => handleDelete(c)}
                        disabled={saveMut.isPending}
                        title="Delete coupon"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Coupon" : "Create New Coupon"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Coupon Code</label>
              <Input
                placeholder="e.g. SUMMER25"
                value={newCoupon.code}
                onChange={(e) =>
                  setNewCoupon((p) => ({ ...p, code: e.target.value.toUpperCase() }))
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Discount (%)</label>
                <Input
                  type="number"
                  min="1"
                  max="99"
                  value={newCoupon.discount_percent}
                  onChange={(e) =>
                    setNewCoupon((p) => ({ ...p, discount_percent: parseInt(e.target.value) || 0 }))
                  }
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Max Uses</label>
                <Input
                  type="number"
                  min="1"
                  value={newCoupon.max_uses}
                  onChange={(e) =>
                    setNewCoupon((p) => ({ ...p, max_uses: parseInt(e.target.value) || 0 }))
                  }
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={newCoupon.active}
                onChange={(e) => setNewCoupon((p) => ({ ...p, active: e.target.checked }))}
              />
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              Coupon is active immediately
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saveMut.isPending || !newCoupon.code} className="cursor-pointer">
              {saveMut.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {editingId ? "Save Changes" : "Generate Coupon"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
