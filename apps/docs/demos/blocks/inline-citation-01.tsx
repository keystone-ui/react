"use client";

// Adapted from shadcn/ui's AI Elements Inline Citation (MIT). Keystone
// changes: for an http or https source the chip is the HoverCard's own link
// to it, so it is phrasing content that can sit inside a <p> and takes
// keyboard focus. On a touch screen, where there is no hover, a tap opens
// the card rather than leaving the reply, and the card's Open source link
// follows it. Any other URL gets no link: the chip is a button.

import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import {
  HoverCard,
  HoverCardContent,
  type HoverCardProps,
  HoverCardTrigger,
} from "@keystoneui/react/hover-card";
import { Message, MessageContent } from "@keystoneui/react/message";
import { cn } from "@keystoneui/react/utils";
import { ArrowUpRight } from "lucide-react";
import { type MouseEvent, type PointerEvent, useRef, useState } from "react";

interface CitationSource {
  /** A sentence or two from the page that supports the claim. */
  snippet: string;
  title: string;
  url: string;
}

const LEADING_WWW = /^www\./;
const LINKABLE_PROTOCOLS = new Set(["http:", "https:"]);

/** The host without a leading `www.`, or "" when the URL has none. */
function domainOf(url: string) {
  try {
    return new URL(url).hostname.replace(LEADING_WWW, "");
  } catch {
    return "";
  }
}

/**
 * The URL to link to, or null when it is not http or https. Sources come
 * from model output, and React blocks only `javascript:` URLs: a `data:` or
 * any other scheme would still render as a clickable link.
 */
function linkableHref(url: string) {
  try {
    const parsed = new URL(url);
    return LINKABLE_PROTOCOLS.has(parsed.protocol) ? parsed.href : null;
  } catch {
    return null;
  }
}

/**
 * The first character as a reader sees it: a whole emoji or accented
 * letter, never half of one.
 */
function firstLetter(text: string) {
  const segments = new Intl.Segmenter().segment(text.trim());
  return segments[Symbol.iterator]().next().value?.segment ?? "";
}

/**
 * A hover card opens on hover and on keyboard focus, and a touch screen has
 * neither, so a tap on the chip followed its link and the card never
 * showed. This makes a touch or pen tap toggle the card instead; a tap
 * outside closes it, as any outside press does. Mouse and keyboard keep the
 * card's own behavior, and a click or Enter on the chip still follows it.
 *
 * Chromium on Linux follows a tap with a mouseleave, which the card reads
 * as the pointer leaving its trigger, so a card a tap opened ignores a
 * hover close.
 */
function useTapToOpen() {
  const [open, setOpen] = useState(false);
  const pointer = useRef<string | null>(null);
  const tapped = useRef(false);
  const onOpenChange: HoverCardProps["onOpenChange"] = (next, details) => {
    if (!next && tapped.current && details.reason === "trigger-hover") {
      return;
    }
    tapped.current = false;
    setOpen(next);
  };
  return {
    root: { onOpenChange, open },
    trigger: {
      onClick: (event: MouseEvent) => {
        const type = pointer.current;
        pointer.current = null;
        if (type === "touch" || type === "pen") {
          event.preventDefault();
          tapped.current = !open;
          setOpen(!open);
        }
      },
      onPointerDown: (event: PointerEvent) => {
        pointer.current = event.pointerType;
      },
    },
  };
}

/**
 * A numbered source chip inside a sentence of a reply. It is a link to the
 * source, so it can sit inside a `<p>`; resting the pointer on it, focusing
 * it with the keyboard or tapping it opens a card with the source's title, a
 * snippet and a link. A source whose URL is not http or https gets no link:
 * the chip is a button that opens the same card, without the link. Number
 * the chips in the order the sources first appear in the reply.
 */
function InlineCitation({
  index,
  source,
}: {
  index: number;
  source: CitationSource;
}) {
  const domain = domainOf(source.url);
  const href = linkableHref(source.url);
  // A page the model gave an empty or blank title is named by its domain,
  // or else its URL.
  const title = source.title.trim() || domain || source.url;
  // A link when the URL is safe to follow; otherwise a button, which still
  // takes the focus that opens the card and is phrasing content too.
  const triggerProps = href
    ? { href, rel: "noreferrer", target: "_blank" }
    : { render: <button type="button" /> };
  const tap = useTapToOpen();
  return (
    <HoverCard {...tap.root}>
      <HoverCardTrigger
        {...tap.trigger}
        className={cn(
          "mx-0.5 inline-flex h-4.5 min-w-4.5 cursor-pointer items-center justify-center rounded-full bg-muted px-1.5 align-middle font-medium text-[0.6875rem] text-muted-foreground tabular-nums leading-none no-underline",
          "transition-[background-color,color] duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))",
          "hover:bg-accent hover:text-accent-foreground active:bg-accent active:text-accent-foreground data-popup-open:bg-accent data-popup-open:text-accent-foreground",
          "focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2"
        )}
        closeDelay={150}
        delay={300}
        {...triggerProps}
      >
        {/* One name for the whole chip: "Source 1: <title> (opens in a
            new tab)". The visible number alone would read as "1". */}
        <span aria-hidden="true">{index}</span>
        <span className="sr-only">
          Source {index}: {title}
          {href ? " (opens in a new tab)" : null}
        </span>
      </HoverCardTrigger>
      <HoverCardContent className="flex w-72 flex-col gap-2">
        {domain ? (
          <span className="flex min-w-0 items-center gap-2 text-muted-foreground text-xs">
            <span
              aria-hidden="true"
              className="flex size-4 shrink-0 items-center justify-center rounded-sm bg-muted font-medium text-[0.625rem] uppercase leading-none"
            >
              {firstLetter(domain)}
            </span>
            <span className="truncate" title={domain}>
              {domain}
            </span>
          </span>
        ) : null}
        <span className="font-medium leading-snug">{title}</span>
        {source.snippet ? (
          <span className="line-clamp-3 text-muted-foreground leading-relaxed">
            {source.snippet}
          </span>
        ) : null}
        {href ? (
          <a
            className="inline-flex w-fit cursor-pointer items-center gap-1 rounded-sm font-medium text-xs underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2 active:underline"
            href={href}
            rel="noreferrer"
            target="_blank"
          >
            Open source
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        ) : null}
      </HoverCardContent>
    </HoverCard>
  );
}

export default function InlineCitation01({
  citations,
}: {
  citations?: [CitationSource, CitationSource, CitationSource];
}) {
  // `citations` replaces the three samples, for the untrusted-URL tests.
  const fontDisplay: CitationSource = {
    snippet:
      "Sets how a web font is shown while it loads: block, swap, fallback or optional. Swap paints the fallback font first and replaces it when the web font arrives.",
    title: "font-display",
    url: "https://reference.example.net/css/font-display",
  };
  const layoutShift: CitationSource = {
    snippet:
      "Measures how far visible content moves without the reader asking it to, across the whole time the page is open.",
    title: "Cumulative Layout Shift",
    url: "https://docs.example.com/metrics/cumulative-layout-shift",
  };
  const sizeAdjust: CitationSource = {
    snippet:
      "Scale a local fallback font with size-adjust and the ascent and descent overrides, so its lines break where the web font's will.",
    title: "Match fallback font metrics with size-adjust",
    url: "https://blog.example.org/fallback-font-metrics",
  };
  const [first, second, third] = citations ?? [
    fontDisplay,
    layoutShift,
    sizeAdjust,
  ];
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 p-4 text-sm">
      <Message align="end">
        <MessageContent>
          <Bubble align="end" variant="muted">
            <BubbleContent>
              Why does my page jump when the fonts load?
            </BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Message>
        <MessageContent className="gap-3 leading-relaxed">
          <p>
            The browser paints your text in a fallback font first, then swaps in
            the web font when it arrives.
            <InlineCitation index={1} source={first} /> When the two fonts have
            different widths, lines break in new places and everything below
            them moves, which counts as layout shift.
            <InlineCitation index={2} source={second} />
          </p>
          <p>
            Give the fallback the web font's metrics with{" "}
            <code className="rounded-sm bg-muted px-1 py-0.5 font-mono text-xs">
              size-adjust
            </code>{" "}
            and the swap stops moving the page.
            <InlineCitation index={3} source={third} />
          </p>
        </MessageContent>
      </Message>
    </div>
  );
}
