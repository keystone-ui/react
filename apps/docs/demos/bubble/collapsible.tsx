"use client";

import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import { Button } from "@keystoneui/react/button";
import { Collapsible, CollapsibleTrigger } from "@keystoneui/react/collapsible";
import { ChevronDown } from "lucide-react";
import { useState } from "react";

const TEXT =
  "The accessibility review found two focus states that were too subtle in dark mode. The dialog and drawer are fine. The menu needs its hover and focus tokens split, so keyboard focus stays visible when the pointer is not involved. Keep the change in the style file rather than the primitive, so other themes can choose their own focus treatment later.";

const PREVIEW_LENGTH = 140;

export default function BubbleCollapsible() {
  const [open, setOpen] = useState(false);
  const long = TEXT.length > PREVIEW_LENGTH;

  return (
    <Bubble className="max-w-sm">
      <BubbleContent>
        <Collapsible onOpenChange={setOpen} open={open}>
          <p>
            {open || !long
              ? TEXT
              : `${TEXT.slice(0, PREVIEW_LENGTH).trimEnd()}…`}
          </p>
          {long ? (
            <CollapsibleTrigger
              render={
                <Button
                  className="-ms-1 mt-1 h-auto gap-1 px-1 text-muted-foreground"
                  size="xs"
                  variant="ghost"
                />
              }
            >
              {open ? "Show less" : "Show more"}
              <ChevronDown
                aria-hidden="true"
                className="transition-[rotate] duration-(--duration-fast) ease-(--ease-ks-out) [[data-panel-open]>&]:rotate-180"
              />
            </CollapsibleTrigger>
          ) : null}
        </Collapsible>
      </BubbleContent>
    </Bubble>
  );
}
