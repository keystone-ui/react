"use client";

import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@keystoneui/react/hover-card";

export default function HoverCardDelay() {
  return (
    <div className="flex gap-6 text-sm">
      <HoverCard>
        <HoverCardTrigger
          className="cursor-pointer font-medium underline underline-offset-4"
          href="#default-delay"
        >
          Default delay
        </HoverCardTrigger>
        <HoverCardContent>
          Opens after 600ms, closes after 300ms.
        </HoverCardContent>
      </HoverCard>
      <HoverCard>
        <HoverCardTrigger
          className="cursor-pointer font-medium underline underline-offset-4"
          closeDelay={100}
          delay={200}
          href="#short-delay"
        >
          Short delay
        </HoverCardTrigger>
        <HoverCardContent>
          Opens after 200ms, closes after 100ms.
        </HoverCardContent>
      </HoverCard>
    </div>
  );
}
