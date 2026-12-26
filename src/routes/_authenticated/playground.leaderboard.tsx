import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/hooks/use-auth";
import { getLeaderboard } from "@/lib/playground/challenges";
import { Trophy, Code2, Sparkles, ArrowRight } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { LeaderboardSkeleton } from "@/components/Skeletons";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/playground/leaderboard")({
  head: () => ({ meta: [{ title: "Leaderboard — Learnify AI" }] }),
  component: LeaderboardPage,
});

function LeaderboardPage() {
  const { user } = useAuth();
  const fetchLeaderboard = useServerFn(getLeaderboard);

  const { data: entries, isLoading } = useQuery({
    queryKey: ["playground-leaderboard"],
    queryFn: () => fetchLeaderboard(),
  });

  const medalEmoji = (rank: number) => {
    if (rank === 1) return "🥇";
    if (rank === 2) return "🥈";
    if (rank === 3) return "🥉";
    return null;
  };

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-[#1D4ED8]/15 text-[#1D4ED8] grid place-items-center border border-[#1D4ED8]/25">
              <Trophy className="h-6 w-6 text-[#FF8A45]" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold">Coding Leaderboard</h1>
              <p className="text-sm text-muted-foreground">
                Top coders ranked by challenges solved and verified points earned.
              </p>
            </div>
          </div>

          <Button asChild size="sm" className="rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold">
            <Link to="/playground/challenges">
              <Code2 className="h-4 w-4 mr-1.5" /> Solve Challenges <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </Link>
          </Button>
        </div>

        {isLoading ? (
          <LeaderboardSkeleton />
        ) : !entries?.length ? (
          <div className="rounded-2xl border border-[#DBEAFE] dark:border-border bg-card p-12 text-center text-muted-foreground space-y-4">
            <Trophy className="h-12 w-12 mx-auto text-[#FF8A45]/50" />
            <div>
              <p className="font-display font-bold text-foreground">No entries yet</p>
              <p className="text-sm mt-1">
                Pass any coding challenge in the IDE to claim your spot on the leaderboard.
              </p>
            </div>
            <Button asChild className="bg-[#1D4ED8] hover:bg-[#1E40AF] text-white rounded-xl">
              <Link to="/playground/challenges">Start Daily Challenge</Link>
            </Button>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#DBEAFE] dark:border-border bg-card overflow-hidden shadow-xs">
            <div className="grid grid-cols-12 gap-2 px-4 py-3 bg-[#1D4ED8]/8 text-[10px] font-bold text-[#1E40AF] dark:text-emerald-300 uppercase tracking-wider border-b border-border/60">
              <div className="col-span-1 text-center">#</div>
              <div className="col-span-5">Builder</div>
              <div className="col-span-2 text-right">Points</div>
              <div className="col-span-2 text-right">Solved</div>
              <div className="col-span-2 text-right">Runs</div>
            </div>
            <div className="divide-y divide-border/50">
              {entries.map((entry: any, i: number) => {
                const rank = entry.rank || i + 1;
                const isMe = user?.id === entry.user_id;
                const medal = medalEmoji(rank);
                return (
                  <div
                    key={entry.user_id}
                    className={cn(
                      "grid grid-cols-12 gap-2 px-4 py-3 text-sm items-center transition-colors",
                      isMe ? "bg-[#1D4ED8]/10" : "hover:bg-muted/40",
                    )}
                  >
                    <div className="col-span-1 text-center font-bold text-xs">
                      {medal || <span className="text-muted-foreground">{rank}</span>}
                    </div>
                    <div className="col-span-5 flex items-center gap-2.5 min-w-0">
                      <Avatar className="h-8 w-8 border border-border/70 shrink-0">
                        <AvatarImage src={entry.profile?.avatar_url} />
                        <AvatarFallback className="text-[11px] bg-[#1D4ED8]/15 text-[#1E40AF] font-bold">
                          {entry.profile?.full_name?.charAt(0) || "B"}
                        </AvatarFallback>
                      </Avatar>
                      <span className={cn("truncate", isMe && "font-bold text-[#1E40AF] dark:text-emerald-300")}>
                        {entry.profile?.full_name || "Learnify Builder"}
                        {isMe && " (You)"}
                      </span>
                    </div>
                    <div className="col-span-2 text-right font-mono font-bold text-[#1D4ED8] dark:text-emerald-300">
                      {entry.total_points}
                    </div>
                    <div className="col-span-2 text-right text-muted-foreground text-xs font-mono">
                      <span className="text-[#1D4ED8]">{entry.easy_solved || 0}E</span>{" "}
                      <span className="text-[#FF8A45]">{entry.medium_solved || 0}M</span>{" "}
                      <span className="text-rose-500">{entry.hard_solved || 0}H</span>
                    </div>
                    <div className="col-span-2 text-right text-xs font-mono text-muted-foreground">
                      {entry.total_runs || entry.challenges_solved || 1}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
