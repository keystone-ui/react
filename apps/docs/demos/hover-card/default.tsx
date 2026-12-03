"use client";

import { Avatar, AvatarFallback } from "@keystoneui/react/avatar";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@keystoneui/react/hover-card";
import { CalendarDays } from "lucide-react";

export default function HoverCardDefault() {
  return (
    <p className="text-muted-foreground text-sm">
      Reviewed by{" "}
      <HoverCard>
        <HoverCardTrigger
          className="cursor-pointer font-medium text-foreground underline underline-offset-4"
          href="#priya-silva"
        >
          @priya
        </HoverCardTrigger>
        <HoverCardContent className="w-72">
          <div className="flex gap-3">
            <Avatar>
              <AvatarFallback>PS</AvatarFallback>
            </Avatar>
            <div className="flex min-w-0 flex-col gap-1">
              <p className="font-medium text-sm">Priya Silva</p>
              <p className="text-muted-foreground text-sm">
                Design engineer on the payments team.
              </p>
              <p className="flex items-center gap-1.5 pt-1 text-muted-foreground text-xs">
                <CalendarDays aria-hidden="true" className="size-3.5" />
                Joined March 2024
              </p>
            </div>
          </div>
        </HoverCardContent>
      </HoverCard>{" "}
      two hours ago.
    </p>
  );
}
