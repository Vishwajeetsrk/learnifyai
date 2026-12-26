import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  Trash2,
  Inbox as InboxIcon,
  Clock,
  CalendarClock,
  Power,
  ArrowRight,
  RotateCcw,
  Wallet,
  GraduationCap,
  Award,
  UserPlus,
  CheckCheck,
  Sparkles,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { NotificationsSkeleton } from "@/components/Skeletons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import { CourseCardVisual } from "@/components/courses/CourseCardVisual";

export const Route = createFileRoute("/_authenticated/inbox")({
  head: () => ({ meta: [{ title: "Inbox — Learnify AI" }] }),
  component: () => <InboxPage />,
});

interface CourseSummary {
  id: string;
  slug: string;
  title: string;
  cover_url: string | null;
  category: string | null;
}

type NotifAction = { to: string; label: string; icon?: any } | null;

function matchCourseFromNotif(
  title: string,
  body: string | null,
  courses: CourseSummary[],
): CourseSummary | null {
  if (!courses.length) return null;
  const t = title.toLowerCase();
  const b = (body ?? "").toLowerCase();

  // Prefer longest title match so specific courses win over short substrings
  const sorted = [...courses].sort((a, b2) => b2.title.length - a.title.length);
  for (const c of sorted) {
    const ct = c.title.toLowerCase().trim();
    if (ct && (t.includes(ct) || b.includes(ct))) {
      return c;
    }
  }
  return null;
}

function getNotifAction(
  title: string,
  body: string | null,
  matchedCourse: CourseSummary | null,
): NotifAction {
  const t = title.toLowerCase();
  const b = (body ?? "").toLowerCase();
  if (matchedCourse) {
    return {
      to: `/courses/${matchedCourse.slug}`,
      label: "Open course",
      icon: GraduationCap,
    };
  }
  if (t.startsWith("new lesson"))
    return { to: "/courses", label: "View course", icon: GraduationCap };
  if (
    t.includes("withdrawal") ||
    t.includes("wallet") ||
    b.includes("wallet") ||
    b.includes("credited") ||
    t.includes("royalty")
  )
    return { to: "/wallet", label: "View wallet", icon: Wallet };
  if (t.includes("certificate") || b.includes("certificate"))
    return { to: "/certificates", label: "View certificates", icon: Award };
  if (t.includes("creator") || b.includes("creator"))
    return { to: "/creator", label: "Creator dashboard", icon: UserPlus };
  return null;
}

function isFlashcardBody(body: string | null): boolean {
  if (!body) return false;
  try {
    const parsed = JSON.parse(body);
    return !!(parsed.cards && Array.isArray(parsed.cards));
  } catch {
    return false;
  }
}

function FlashcardViewer({ body }: { body: string }) {
  const parsed = JSON.parse(body);
  const cards = parsed.cards as Array<{ front: string; back: string }>;
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const card = cards[idx];

  if (!card) return null;

  return (
    <div className="mt-3 space-y-3">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{cards.length} cards</span>
        <span>
          {idx + 1} / {cards.length}
        </span>
      </div>
      <div
        className="relative w-full aspect-[2/1] cursor-pointer select-none"
        onClick={() => setFlipped(!flipped)}
        style={{ perspective: "1000px" }}
      >
        <div
          className="absolute inset-0 rounded-xl border-2 bg-card transition-transform duration-300"
          style={{
            transformStyle: "preserve-3d",
            transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
          }}
        >
          <div
            className="absolute inset-0 flex items-center justify-center p-6"
            style={{ backfaceVisibility: "hidden" }}
          >
            <p className="text-center font-medium text-sm">{card.front}</p>
          </div>
          <div
            className="absolute inset-0 flex items-center justify-center p-6 bg-[#1D4ED8]/5"
            style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
          >
            <p className="text-center text-sm text-muted-foreground">{card.back}</p>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-center gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={idx === 0}
          onClick={() => {
            setFlipped(false);
            setIdx(idx - 1);
          }}
        >
          Previous
        </Button>
        <Button size="sm" variant="outline" onClick={() => setFlipped(!flipped)}>
          <RotateCcw className="h-3 w-3 mr-1" /> Flip
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={idx >= cards.length - 1}
          onClick={() => {
            setFlipped(false);
            setIdx(idx + 1);
          }}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

export function InboxPage({ embedded = false }: { embedded?: boolean }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [notifFilter, setNotifFilter] = useState<"all" | "unread" | "courses">("all");

  const notifs = useQuery({
    enabled: !!user,
    queryKey: ["inbox-notifs", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data ?? [];
    },
  });

  const coursesMeta = useQuery({
    enabled: !!user,
    queryKey: ["inbox-courses-meta"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("courses")
        .select("id, slug, title, cover_url, category")
        .limit(200);
      if (error) return [];
      return (data ?? []) as CourseSummary[];
    },
    staleTime: 5 * 60 * 1000,
  });

  const reminders = useQuery({
    enabled: !!user,
    queryKey: ["inbox-reminders", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("scheduled_reminders")
        .select("*")
        .order("next_run_at", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  // Deduplicate exact repeat alerts emitted within the same day/hour
  const groupedNotifs = useMemo(() => {
    const raw = notifs.data ?? [];
    const map = new Map<
      string,
      {
        item: (typeof raw)[number];
        ids: string[];
        hasUnread: boolean;
        repeatCount: number;
      }
    >();

    for (const n of raw) {
      const hourBucket = n.created_at ? n.created_at.slice(0, 13) : "unknown";
      const key = `${n.title.trim().toLowerCase()}|${(n.body ?? "").trim().toLowerCase()}|${hourBucket}`;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          item: n,
          ids: [n.id],
          hasUnread: !n.read,
          repeatCount: 1,
        });
      } else {
        existing.ids.push(n.id);
        if (!n.read) existing.hasUnread = true;
        existing.repeatCount += 1;
      }
    }

    return Array.from(map.values());
  }, [notifs.data]);

  const unreadCount = useMemo(
    () => groupedNotifs.filter((g) => g.hasUnread).length,
    [groupedNotifs],
  );

  const visibleNotifs = useMemo(() => {
    const courses = coursesMeta.data ?? [];
    return groupedNotifs.filter((g) => {
      if (notifFilter === "unread") return g.hasUnread;
      if (notifFilter === "courses") {
        const t = g.item.title.toLowerCase();
        return (
          t.includes("lesson") ||
          t.includes("course") ||
          Boolean(matchCourseFromNotif(g.item.title, g.item.body, courses))
        );
      }
      return true;
    });
  }, [groupedNotifs, notifFilter, coursesMeta.data]);

  const markReadIds = async (ids: string[]) => {
    if (!ids.length) return;
    await supabase.from("notifications").update({ read: true }).in("id", ids);
    qc.invalidateQueries({ queryKey: ["inbox-notifs"] });
  };

  const markAllRead = async () => {
    if (!user) return;
    const allUnreadIds = (notifs.data ?? []).filter((n) => !n.read).map((n) => n.id);
    if (!allUnreadIds.length) return;
    await supabase.from("notifications").update({ read: true }).in("id", allUnreadIds);
    qc.invalidateQueries({ queryKey: ["inbox-notifs"] });
    toast.success("All notifications marked as read");
  };

  const delIds = async (ids: string[]) => {
    if (!ids.length) return;
    await supabase.from("notifications").delete().in("id", ids);
    qc.invalidateQueries({ queryKey: ["inbox-notifs"] });
    toast.success(ids.length > 1 ? `Removed ${ids.length} notifications` : "Notification removed");
  };

  const delReminder = async (id: string) => {
    await supabase.from("scheduled_reminders").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["inbox-reminders"] });
    toast.success("Reminder deleted");
  };

  const toggleActive = async (id: string, active: boolean) => {
    await supabase.from("scheduled_reminders").update({ active: !active }).eq("id", id);
    qc.invalidateQueries({ queryKey: ["inbox-reminders"] });
  };

  const mainContent = (
    <div className="px-4 sm:px-6 lg:px-10 py-6 sm:py-10 max-w-4xl">
      {/* Header styled with Learnify Logo Navy + Electric Blue + Cyan accent */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border/70">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-[#0A1128] via-[#1D4ED8] to-[#00A6FB] flex items-center justify-center text-white shadow-md shadow-[#1D4ED8]/25 shrink-0">
            <InboxIcon className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight">
                Inbox
              </h1>
              {unreadCount > 0 && (
                <Badge className="bg-[#FF8A45] hover:bg-[#FF8A45] text-white text-[11px] font-bold">
                  {unreadCount} unread
                </Badge>
              )}
            </div>
            <p className="text-muted-foreground text-xs sm:text-sm mt-0.5">
              Course updates, wallet payouts, and scheduled study reminders.
            </p>
          </div>
        </div>

        {unreadCount > 0 && (
          <Button
            size="sm"
            variant="outline"
            onClick={markAllRead}
            className="gap-1.5 border-[#1D4ED8]/30 text-[#1D4ED8] dark:text-[#38BDF8] hover:bg-[#1D4ED8]/10 self-start sm:self-auto"
          >
            <CheckCheck className="h-4 w-4" /> Mark all read
          </Button>
        )}
      </div>

      <Tabs defaultValue="notifs" className="mt-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <TabsList className="w-full sm:w-auto">
            <TabsTrigger
              value="notifs"
              className="flex-1 sm:flex-initial text-xs sm:text-sm px-3 sm:px-4 gap-1.5"
            >
              <Bell className="h-3.5 w-3.5" />
              <span>Notifications</span>
              {groupedNotifs.length > 0 && (
                <span className="ml-0.5 text-[10px] px-1.5 py-0.2 rounded-full bg-[#1D4ED8]/12 text-[#1D4ED8] dark:text-[#38BDF8] font-semibold">
                  {groupedNotifs.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="reminders"
              className="flex-1 sm:flex-initial text-xs sm:text-sm px-3 sm:px-4 gap-1.5"
            >
              <CalendarClock className="h-3.5 w-3.5" />
              <span>Study Reminders</span>
            </TabsTrigger>
          </TabsList>

          {/* Clean Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {(
              [
                { id: "all", label: "All" },
                { id: "unread", label: `Unread (${unreadCount})` },
                { id: "courses", label: "Courses" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setNotifFilter(f.id)}
                className={cn(
                  "px-3 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap cursor-pointer border",
                  notifFilter === f.id
                    ? "bg-[#0A1128] text-white border-[#1D4ED8] shadow-xs"
                    : "bg-card text-muted-foreground border-border hover:border-[#1D4ED8]/40 hover:text-foreground",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <TabsContent value="notifs" className="space-y-3 pt-4">
          {notifs.isLoading ? (
            <NotificationsSkeleton />
          ) : visibleNotifs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center space-y-2">
              <Sparkles className="h-8 w-8 text-[#00A6FB] mx-auto opacity-80" />
              <p className="text-sm font-medium text-foreground">
                {notifFilter === "all"
                  ? "No notifications yet."
                  : `No ${notifFilter} notifications right now.`}
              </p>
              <p className="text-xs text-muted-foreground">
                New lessons, certificates, wallet credits, and creator updates appear here.
              </p>
            </div>
          ) : (
            visibleNotifs.map(({ item: n, ids, hasUnread, repeatCount }) => {
              const matchedCourse = matchCourseFromNotif(
                n.title,
                n.body,
                coursesMeta.data ?? [],
              );
              const action = getNotifAction(n.title, n.body, matchedCourse);
              const isFlashcard = isFlashcardBody(n.body);
              return (
                <div
                  key={n.id}
                  className={cn(
                    "group border rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row gap-3 sm:gap-4 transition-all",
                    hasUnread
                      ? "bg-gradient-to-r from-[#1D4ED8]/[0.06] via-card to-[#00A6FB]/[0.04] border-[#1D4ED8]/35 shadow-xs"
                      : "bg-card border-border/80",
                    action && "cursor-pointer hover:border-[#00A6FB]/60 hover:shadow-md",
                  )}
                  onClick={() => {
                    if (hasUnread) markReadIds(ids);
                    if (action) navigate({ to: action.to as any });
                  }}
                >
                  {/* Visual Preview: Course Cover Thumbnail OR Brand Icon */}
                  {matchedCourse ? (
                    <div className="w-full sm:w-32 shrink-0 rounded-xl overflow-hidden border border-border/60 shadow-xs">
                      <CourseCardVisual course={matchedCourse} />
                    </div>
                  ) : (
                    <div
                      className={cn(
                        "h-10 w-10 rounded-xl grid place-items-center shrink-0 mt-0.5 border",
                        hasUnread
                          ? "bg-[#1D4ED8]/15 border-[#1D4ED8]/30 text-[#1D4ED8] dark:text-[#38BDF8]"
                          : "bg-muted border-border text-muted-foreground",
                      )}
                    >
                      {action?.icon ? (
                        <action.icon className="h-4.5 w-4.5" />
                      ) : (
                        <Bell className="h-4.5 w-4.5" />
                      )}
                    </div>
                  )}

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-display font-semibold text-sm sm:text-base text-foreground group-hover:text-[#1D4ED8] dark:group-hover:text-[#38BDF8] transition-colors">
                            {n.title}
                          </h3>
                          {repeatCount > 1 && (
                            <Badge variant="outline" className="text-[10px] h-5 px-1.5 text-muted-foreground">
                              ×{repeatCount} updates
                            </Badge>
                          )}
                        </div>
                        {hasUnread && (
                          <Badge className="bg-[#1D4ED8] hover:bg-[#1D4ED8] text-white text-[10px] shrink-0 h-5">
                            New
                          </Badge>
                        )}
                      </div>

                      {n.body && !isFlashcard && (
                        <p className="text-xs sm:text-sm text-muted-foreground whitespace-pre-wrap mt-1 line-clamp-3 sm:line-clamp-none">
                          {n.body}
                        </p>
                      )}
                      {n.body && isFlashcard && <FlashcardViewer body={n.body} />}
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-3 pt-2 border-t border-border/50 flex-wrap">
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="text-[11px] text-muted-foreground font-mono">
                          {format(new Date(n.created_at), "dd MMM yyyy · HH:mm")}
                        </span>
                        {action && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] dark:text-[#38BDF8]">
                            {action.label} <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                          </span>
                        )}
                      </div>

                      <div
                        className="flex items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {hasUnread && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => markReadIds(ids)}
                            className="h-7 text-xs px-2.5 text-[#1D4ED8] dark:text-[#38BDF8] hover:bg-[#1D4ED8]/10"
                          >
                            Mark read
                          </Button>
                        )}
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => delIds(ids)}
                          aria-label="Delete notification"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </TabsContent>

        <TabsContent value="reminders" className="space-y-2.5 pt-4">
          {reminders.isLoading ? (
            <NotificationsSkeleton />
          ) : (reminders.data ?? []).length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center space-y-2">
              <Clock className="h-8 w-8 text-[#1D4ED8] mx-auto opacity-80" />
              <p className="text-sm font-medium text-foreground">No scheduled reminders.</p>
              <p className="text-xs text-muted-foreground">
                Create one from{" "}
                <a href="/ai-tools" className="text-[#1D4ED8] dark:text-[#38BDF8] underline font-medium">
                  AI Tools → Smart Reminders
                </a>
                .
              </p>
            </div>
          ) : (
            (reminders.data ?? []).map((r) => (
              <div
                key={r.id}
                className="border rounded-2xl p-3.5 sm:p-4 flex gap-3 cursor-pointer bg-card hover:border-[#00A6FB]/50 transition-all"
                onClick={() => navigate({ to: "/ai-tools" })}
              >
                <div className="h-9 w-9 rounded-xl bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#38BDF8] grid place-items-center shrink-0">
                  <Clock className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-sm">{r.title}</h3>
                  {r.body && (
                    <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2 mt-1">
                      {r.body}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <Badge variant="outline" className="text-[10px]">
                      {r.frequency}
                    </Badge>
                    <span className="text-[11px] text-muted-foreground">
                      Next: {format(new Date(r.next_run_at), "dd MMM yyyy · HH:mm")}
                    </span>
                    {!r.active && (
                      <Badge variant="secondary" className="text-[10px]">
                        paused
                      </Badge>
                    )}
                  </div>
                </div>
                <div
                  className="flex flex-row sm:flex-col gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => toggleActive(r.id, r.active)}
                    className="h-8 w-8"
                    aria-label={r.active ? "Pause reminder" : "Resume reminder"}
                  >
                    <Power
                      className={cn(
                        "h-4 w-4",
                        r.active ? "text-[#00A6FB]" : "text-muted-foreground",
                      )}
                    />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => delReminder(r.id)}
                    className="h-8 w-8"
                    aria-label="Delete reminder"
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );

  if (embedded) return mainContent;
  return <AppShell>{mainContent}</AppShell>;
}
