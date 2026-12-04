"use client";

// Adapted from shadcn/ui's AI Elements Sources (MIT), rebuilt on Keystone's
// Trace: the count collapses the list, a source with an http or https URL
// is a link that opens in a new tab (any other URL shows as text), and a
// lettered placeholder stands in for the favicon.

import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import { Message, MessageContent } from "@keystoneui/react/message";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@keystoneui/react/trace";
import { ArrowUpRight, Globe } from "lucide-react";

interface Source {
  /** The page's title. Without one, the line shows the domain. */
  title?: string;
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

// The copy is English, so counts are too: "1,284 sources" on server and client.
const countFormat = new Intl.NumberFormat("en");

/**
 * The first character as a reader sees it: a whole emoji or accented
 * letter, never half of one.
 */
function firstLetter(text: string) {
  const segments = new Intl.Segmenter().segment(text.trim());
  return segments[Symbol.iterator]().next().value?.segment ?? "";
}

/** One line per page: an agent often cites the same page more than once. */
function uniqueByUrl(sources: Source[]) {
  const seen = new Set<string>();
  return sources.filter((source) => {
    if (seen.has(source.url)) {
      return false;
    }
    seen.add(source.url);
    return true;
  });
}

/**
 * The links the agent used for a reply. One line says how many there are,
 * "Used 4 sources", and opens into a link for each page: a placeholder in
 * place of its favicon, its title and its domain. A source whose URL is not
 * http or https shows as text, without a link. Swap the placeholder for an
 * `<img>` if you store favicons.
 */
function Sources({
  defaultOpen = false,
  sources,
}: {
  defaultOpen?: boolean;
  sources: Source[];
}) {
  const unique = uniqueByUrl(sources);
  if (unique.length === 0) {
    return null;
  }
  return (
    <Trace>
      <TraceCollapsible defaultOpen={defaultOpen}>
        <TraceCollapsibleTrigger>
          <TraceLine>
            <TraceIcon>
              <Globe />
            </TraceIcon>
            <TraceTitle>
              Used {countFormat.format(unique.length)}{" "}
              {unique.length === 1 ? "source" : "sources"}
            </TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <Trace>
            {unique.map((source) => {
              const domain = domainOf(source.url);
              const href = linkableHref(source.url);
              // A page the model gave an empty or blank title is named by
              // its domain, or else its URL.
              const ownTitle = source.title?.trim();
              const title = ownTitle || domain || source.url;
              const details = (
                <>
                  <TraceIcon>
                    <span
                      className="flex size-4 items-center justify-center rounded-sm bg-muted font-medium text-[0.625rem] text-muted-foreground uppercase leading-none"
                      data-slot="source-favicon"
                    >
                      {firstLetter(domain || title)}
                    </span>
                  </TraceIcon>
                  <TraceTitle>{title}</TraceTitle>
                  {ownTitle && domain ? (
                    // The title comes first: a host takes at most 40% of
                    // the line and gives way with the title when the line
                    // is short; its full name is its `title`.
                    <TraceDescription className="max-w-[40%] shrink">
                      {domain}
                    </TraceDescription>
                  ) : null}
                </>
              );
              if (!href) {
                return <TraceLine key={source.url}>{details}</TraceLine>;
              }
              return (
                <a
                  href={href}
                  key={source.url}
                  rel="noreferrer"
                  target="_blank"
                >
                  <TraceLine>
                    {details}
                    <TraceIcon>
                      <ArrowUpRight />
                    </TraceIcon>
                    <span className="sr-only"> (opens in a new tab)</span>
                  </TraceLine>
                </a>
              );
            })}
          </Trace>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}

export default function Sources01({ sources }: { sources?: Source[] }) {
  // The same page twice, as agents often cite it: the list shows it once.
  // `sources` replaces the sample, for the stories' untrusted-URL test.
  const sample: Source[] = [
    {
      title: "Dialog (modal) pattern",
      url: "https://docs.example.com/patterns/dialog-modal",
    },
    {
      title: "Managing focus when a dialog opens and closes",
      url: "https://blog.example.org/dialog-focus",
    },
    {
      title: "Dialog (modal) pattern",
      url: "https://docs.example.com/patterns/dialog-modal",
    },
    {
      title: "The inert attribute",
      url: "https://reference.example.net/html/inert",
    },
    { url: "https://www.example.com/a11y/focus-trap-checklist" },
  ];
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 p-4 text-sm">
      <Message align="end">
        <MessageContent>
          <Bubble align="end" variant="muted">
            <BubbleContent>
              How do I keep focus inside a modal dialog?
            </BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Message>
        <MessageContent className="gap-3">
          <p className="leading-relaxed">
            Move focus into the dialog when it opens, keep Tab and Shift+Tab
            cycling through its controls, and close it on Escape. When it
            closes, send focus back to the button that opened it. Mark the rest
            of the page inert so a screen reader cannot wander behind it.
          </p>
          <Sources sources={sources ?? sample} />
        </MessageContent>
      </Message>
    </div>
  );
}
