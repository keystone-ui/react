"use client";

import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import { RotateCcw } from "lucide-react";

export default function BubblePressable() {
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <Bubble align="end" variant="destructive">
        <BubbleContent render={<button type="button" />}>
          <span className="flex items-center gap-1.5">
            <RotateCcw aria-hidden="true" className="size-3.5" />
            Not sent. Press to retry.
          </span>
        </BubbleContent>
      </Bubble>
      <Bubble variant="outline">
        <BubbleContent render={<a href="#order-4821" />}>
          Open order 4821
        </BubbleContent>
      </Bubble>
    </div>
  );
}
