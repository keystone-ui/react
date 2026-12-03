"use client";

// Adapted from shadcn/ui's AI Elements Sources (MIT), rebuilt on Keystone's
// Trace: the count collapses the list, each source is a real link that
// opens in a new tab, and a lettered placeholder stands in for the favicon.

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

/** The host without a leading `www.`, shown after the title. */
function domainOf(url: string) {
  try {
    return new URL(url).hostname.replace(LEADING_WWW, "");
  } catch {
    return url;
  }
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
 * place of its favicon, its title and its domain. Swap the placeholder for
 * an `<img>` if you store favicons.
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
              Used {unique.length} {unique.length === 1 ? "source" : "sources"}
            </TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <Trace>
            {unique.map((source) => {
              const domain = domainOf(source.url);
              return (
                <a
                  href={source.url}
                  key={source.url}
                  rel="noreferrer"
                  target="_blank"
                >
                  <TraceLine>
                    <TraceIcon>
                      <span
                        className="flex size-4 items-center justify-center rounded-sm bg-muted font-medium text-[0.625rem] text-muted-foreground uppercase leading-none"
                        data-slot="source-favicon"
                      >
                        {domain.charAt(0)}
                      </span>
                    </TraceIcon>
                    <TraceTitle>{source.title ?? domain}</TraceTitle>
                    {source.title ? (
                      <TraceDescription>{domain}</TraceDescription>
                    ) : null}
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

export default function Sources01() {
  // The same page twice, as agents often cite it: the list shows it once.
  const sources: Source[] = [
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
          <Sources sources={sources} />
        </MessageContent>
      </Message>
    </div>
  );
}
