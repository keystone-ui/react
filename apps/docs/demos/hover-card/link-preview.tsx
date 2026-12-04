"use client";

import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@keystoneui/react/hover-card";
import { Globe } from "lucide-react";

export default function HoverCardLinkPreview() {
  return (
    <p className="max-w-sm text-muted-foreground text-sm leading-relaxed">
      Pin your installs in CI by following the{" "}
      <HoverCard>
        <HoverCardTrigger
          className="cursor-pointer font-medium text-foreground underline underline-offset-4"
          href="https://pnpm.io/continuous-integration"
          rel="noreferrer"
          target="_blank"
        >
          continuous integration guide
          <span className="sr-only"> (opens in a new tab)</span>
        </HoverCardTrigger>
        <HoverCardContent align="start" className="w-80 p-0">
          <div className="flex flex-col gap-1.5 p-4">
            <p className="flex items-center gap-1.5 text-muted-foreground text-xs">
              <Globe aria-hidden="true" className="size-3.5" />
              pnpm.io
            </p>
            <p className="font-medium text-sm">Continuous integration</p>
            <p className="text-muted-foreground text-sm">
              Cache the store between runs and install with a frozen lockfile,
              so CI fails when package.json and the lockfile disagree.
            </p>
          </div>
        </HoverCardContent>
      </HoverCard>
      .
    </p>
  );
}
