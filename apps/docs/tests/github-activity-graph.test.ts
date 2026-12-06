/**
 * GitHub reports commits per week. The changelog graph drew seven day cells
 * for each week and spread the week's total across them, a daily split
 * nobody measured, and on a phone each of those cells was 3px wide and 3px
 * tall. One cell per week shows what the data holds.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const { weeks } = vi.hoisted(() => ({
  weeks: Array.from({ length: 52 }, (_, week) => {
    if (week === 10) {
      return 8;
    }
    return week === 20 ? 2 : 0;
  }),
}));

vi.mock("next/cache", () => ({ cacheLife: () => undefined }));
vi.mock("@/lib/github-stats", () => ({
  loadGitHubStatsOrNull: () =>
    Promise.resolve({ weeklyData: weeks, totalCommits: 10, prCount: 3 }),
}));

import { GitHubActivityGraph } from "@/components/github-activity-graph";

const CELL = /<div class="([^"]*)" title="(Week [^"]*)"/g;

async function cells() {
  const html = renderToStaticMarkup(await GitHubActivityGraph());
  return [...html.matchAll(CELL)].map(([, className, title]) => ({
    classes: (className ?? "").split(" "),
    title,
  }));
}

describe("the changelog activity graph", () => {
  it("draws one cell per week, in order", async () => {
    const drawn = await cells();
    expect(drawn).toHaveLength(52);
    expect(drawn[0]?.title).toBe("Week 1 of 52: 0 commits");
    expect(drawn[10]?.title).toBe("Week 11 of 52: 8 commits");
    expect(drawn[51]?.title).toBe("Week 52 of 52: 0 commits");
  });

  it("shades each week by its own total", async () => {
    const drawn = await cells();
    expect(drawn[10]?.classes).toContain("bg-success/80");
    expect(drawn[20]?.classes).toContain("bg-success/20");
    expect(drawn[0]?.classes).toContain("bg-muted/30");
  });

  // A square cell is as tall as 1/52 of the width, 3px on a 320px phone.
  it("keeps a cell's height when the row narrows", async () => {
    for (const cell of await cells()) {
      expect(cell.classes).not.toContain("aspect-square");
      expect(cell.classes).toContain("h-8");
    }
  });
});
