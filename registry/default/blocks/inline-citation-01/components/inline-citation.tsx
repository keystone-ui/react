"use client";

// Adapted from shadcn/ui's AI Elements Inline Citation (MIT). Keystone
// changes: the chip is the HoverCard's own link to the source rather than a
// button, so it is phrasing content that can sit inside a <p>, it takes
// keyboard focus, and on a touch screen, where there is no hover, a tap
// follows the link.

import { ArrowUpRight } from "lucide-react";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import { cn } from "@/lib/utils";

interface CitationSource {
  /** A sentence or two from the page that supports the claim. */
  snippet: string;
  title: string;
  url: string;
}

const LEADING_WWW = /^www\./;

function domainOf(url: string) {
  try {
    return new URL(url).hostname.replace(LEADING_WWW, "");
  } catch {
    return url;
  }
}

/**
 * A numbered source chip inside a sentence of a reply. It is a link to the
 * source, so it can sit inside a `<p>`; resting the pointer on it, or
 * focusing it with the keyboard, opens a card with the source's title, a
 * snippet and a link. Number the chips in the order the sources first
 * appear in the reply.
 */
export function InlineCitation({
  index,
  source,
}: {
  index: number;
  source: CitationSource;
}) {
  const domain = domainOf(source.url);
  return (
    <HoverCard>
      <HoverCardTrigger
        className={cn(
          "mx-0.5 inline-flex h-4.5 min-w-4.5 cursor-pointer items-center justify-center rounded-full bg-muted px-1.5 align-middle font-medium text-[0.6875rem] text-muted-foreground tabular-nums leading-none no-underline",
          "transition-[background-color,color] duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))",
          "hover:bg-accent hover:text-accent-foreground data-popup-open:bg-accent data-popup-open:text-accent-foreground",
          "focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2"
        )}
        closeDelay={150}
        delay={300}
        href={source.url}
        rel="noreferrer"
        target="_blank"
      >
        {/* One name for the whole chip: "Source 1: <title> (opens in a
            new tab)". The visible number alone would read as "1". */}
        <span aria-hidden="true">{index}</span>
        <span className="sr-only">
          Source {index}: {source.title} (opens in a new tab)
        </span>
      </HoverCardTrigger>
      <HoverCardContent className="flex w-72 flex-col gap-2">
        <span className="flex min-w-0 items-center gap-2 text-muted-foreground text-xs">
          <span
            aria-hidden="true"
            className="flex size-4 shrink-0 items-center justify-center rounded-sm bg-muted font-medium text-[0.625rem] uppercase leading-none"
          >
            {domain.charAt(0)}
          </span>
          <span className="truncate">{domain}</span>
        </span>
        <span className="font-medium leading-snug">{source.title}</span>
        <span className="line-clamp-3 text-muted-foreground leading-relaxed">
          {source.snippet}
        </span>
        <a
          className="inline-flex w-fit cursor-pointer items-center gap-1 rounded-sm font-medium text-xs underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2"
          href={source.url}
          rel="noreferrer"
          target="_blank"
        >
          Open source
          <ArrowUpRight aria-hidden="true" className="size-3.5" />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </HoverCardContent>
    </HoverCard>
  );
}
