import type { Metadata } from "next";

import { changelog } from "@/.source/server";
import { GitHubActivityGraph } from "@/components/github-activity-graph";
import { getMDXComponents } from "@/mdx-components";

export const metadata: Metadata = {
  title: "Changelog",
  description: "All notable changes to Keystone UI.",
  alternates: { canonical: "/changelog" },
  openGraph: { url: "/changelog" },
};

// A release date is a date-only string, which parses as UTC midnight, so it
// is formatted in UTC: in any zone west of UTC the local day is the one
// before ("2026-10-11" read "October 10, 2026").
const dateFormatter = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});

function toDate(value: string | Date) {
  return value instanceof Date ? value : new Date(value);
}

export default function ChangelogPage() {
  const entries = [...changelog].sort((a, b) => {
    if (!a.version && b.version) {
      return -1;
    }
    if (a.version && !b.version) {
      return 1;
    }
    const dateDiff = toDate(b.date).getTime() - toDate(a.date).getTime();
    if (dateDiff !== 0) {
      return dateDiff;
    }
    if (a.version && b.version) {
      return b.version.localeCompare(a.version, undefined, { numeric: true });
    }
    return 0;
  });

  return (
    <main className="py-16">
      <div className="mx-auto max-w-[100rem] px-6">
        {/* No Suspense: the stats are cached for a year, so the header is in
            the prerendered page. Behind a boundary it streamed in after every
            release note, and the notes dropped when it arrived. */}
        <GitHubActivityGraph />
      </div>

      <div className="mx-auto max-w-5xl px-6">
        {entries.length === 0 ? (
          <p className="text-muted-foreground">No releases yet.</p>
        ) : (
          <div className="divide-y divide-border/60">
            {entries.map((entry) => {
              const MDX = entry.body;
              const date = toDate(entry.date);

              return (
                <article
                  className="grid gap-8 py-12 md:grid-cols-[12rem_minmax(0,1fr)]"
                  key={entry.info.path}
                >
                  <div className="md:sticky md:top-24 md:self-start print:static">
                    {entry.version ? (
                      <>
                        <a
                          className="inline-flex rounded-full border border-border border-dashed px-3 py-1 font-mono text-sm transition-colors duration-(--duration-fast) ease-(--ease-ks-out) hover:border-foreground"
                          href={`https://www.npmjs.com/package/@keystoneui/react/v/${entry.version}`}
                          rel="noreferrer"
                          target="_blank"
                        >
                          v{entry.version}
                        </a>
                        <time
                          className="mt-2 block text-muted-foreground text-sm"
                          dateTime={date.toISOString()}
                        >
                          {dateFormatter.format(date)}
                        </time>
                      </>
                    ) : (
                      <span className="inline-flex rounded-full border border-border border-dashed px-3 py-1 font-mono text-muted-foreground text-sm">
                        Unreleased
                      </span>
                    )}
                  </div>

                  <div>
                    <h2 className="mb-6 font-semibold text-2xl tracking-tight">
                      {entry.description}
                    </h2>
                    <div className="prose dark:prose-invert max-w-none">
                      <MDX components={getMDXComponents()} />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
