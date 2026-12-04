import { Skeleton } from "@keystoneui/react/skeleton";
import { cacheLife } from "next/cache";

import { cn } from "@/lib/cn";
import { type GitHubStats, loadGitHubStatsOrNull } from "@/lib/github-stats";

type ActivityLevel = 0 | 1 | 2 | 3 | 4;

const ACTIVITY_COLORS: Record<ActivityLevel, string> = {
  0: "bg-muted/30",
  1: "bg-success/20",
  2: "bg-success/40",
  3: "bg-success/60",
  4: "bg-success/80",
};

function getActivityLevel(count: number, max: number): ActivityLevel {
  if (count === 0) {
    return 0;
  }
  const ratio = count / max;
  if (ratio <= 0.25) {
    return 1;
  }
  if (ratio <= 0.5) {
    return 2;
  }
  if (ratio <= 0.75) {
    return 3;
  }
  return 4;
}

async function fetchGitHubStats(): Promise<GitHubStats | null> {
  // Cached with the one-year profile so /changelog stays fully static under
  // Cache Components; Date.now() is allowed inside a cached function. No
  // fetch TTL here: one turned /changelog into an ISR route, and on the
  // Worker's read-only static-assets cache every request then fell through
  // to the Next server instead of being served from assets. Anything but two
  // clean 200s comes back as null, so a rate-limited build renders the
  // neutral header below instead of caching "0 commits" for a year. It must
  // not throw: an error inside "use cache" fails the prerender even though
  // the component would catch it.
  "use cache";
  cacheLife("static");
  return await loadGitHubStatsOrNull();
}

// The copy is English, and the page renders on the server, so counts are
// formatted in English rather than in the build machine's locale.
const countFormat = new Intl.NumberFormat("en");

/**
 * One day's cell. GitHub reports commits per week, so a cell's shade spreads
 * the week's total over its days, and its title gives the week's real total
 * rather than a per-day count nobody measured.
 */
function ActivityCell({
  count,
  maxCount,
  weekIndex,
  weekTotal,
}: {
  count: number;
  maxCount: number;
  weekIndex: number;
  weekTotal: number;
}) {
  const level = getActivityLevel(count, maxCount);

  return (
    <div
      className={cn(
        "aspect-square w-full border-[0.5px] border-background border-dashed transition-colors hover:bg-success",
        ACTIVITY_COLORS[level],
        level === 0 && "border-border/30"
      )}
      title={`Week ${weekIndex + 1} of 52: ${countFormat.format(weekTotal)} commit${
        weekTotal === 1 ? "" : "s"
      }`}
    />
  );
}

export function GitHubActivityGraphSkeleton() {
  return (
    <div className="flex flex-col gap-6 pt-3 pb-12">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-7 w-32" />
        <Skeleton className="h-5 w-72" />
      </div>
      <div className="grid w-full grid-flow-col grid-cols-52 grid-rows-7 gap-0.5">
        {Array.from({ length: 52 * 7 }).map((_, i) => (
          <div
            className="aspect-square w-full animate-pulse bg-accent"
            key={`activity-skeleton-${i.toString()}`}
          />
        ))}
      </div>
    </div>
  );
}

function ChangelogHeaderFallback() {
  return (
    <div className="flex flex-col gap-2 pb-12">
      <h1 className="font-bold text-4xl tracking-tight">Changelog</h1>
      <p className="text-muted-foreground">
        All notable changes to Keystone UI are documented here.
      </p>
    </div>
  );
}

export async function GitHubActivityGraph() {
  const stats = await fetchGitHubStats();
  if (!stats) {
    return <ChangelogHeaderFallback />;
  }
  const { weeklyData, totalCommits, prCount } = stats;

  const dailyData: number[][] = weeklyData.map((weekTotal) => {
    const days: number[] = [];
    let remaining = weekTotal;

    for (let day = 0; day < 7; day++) {
      if (day === 6) {
        days.push(remaining);
      } else {
        const portion = Math.floor(remaining / (7 - day));
        days.push(portion);
        remaining -= portion;
      }
    }
    return days;
  });

  const maxDailyCommits = Math.max(...dailyData.flat(), 1);

  return (
    <div className="flex flex-col gap-6 pt-3 pb-12">
      <div className="flex flex-col gap-2">
        <h1 className="font-bold text-4xl tracking-tight">Changelog</h1>
        <p className="text-muted-foreground">
          We&apos;re shipping a lot,{" "}
          <span className="font-medium text-success-text tabular-nums">
            {countFormat.format(totalCommits)} commit
            {totalCommits === 1 ? "" : "s"}
          </span>{" "}
          and{" "}
          <span className="font-medium text-success-text tabular-nums">
            {countFormat.format(prCount)} PR{prCount === 1 ? "" : "s"}
          </span>{" "}
          in the past year.
        </p>
      </div>

      <div className="relative w-full">
        <div className="grid w-full grid-flow-col grid-cols-52 grid-rows-7 gap-0.5">
          {dailyData.map((week, weekIndex) =>
            week.map((dayCount, dayIndex) => (
              <ActivityCell
                count={dayCount}
                key={`activity-cell-${weekIndex.toString()}-${dayIndex.toString()}`}
                maxCount={maxDailyCommits}
                weekIndex={weekIndex}
                weekTotal={weeklyData[weekIndex] ?? 0}
              />
            ))
          )}
        </div>
        <div className="mt-2 flex items-center justify-end gap-2 text-muted-foreground text-xs">
          <span>Less</span>
          <div className="flex gap-0.5">
            {([0, 1, 2, 3, 4] as ActivityLevel[]).map((level) => (
              <div
                className={cn(
                  "size-2.5 border border-dashed",
                  ACTIVITY_COLORS[level],
                  level === 0 && "border-border/30"
                )}
                key={level}
              />
            ))}
          </div>
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
