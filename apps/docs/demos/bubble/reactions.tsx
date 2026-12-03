"use client";

import {
  Bubble,
  BubbleContent,
  BubbleReactions,
} from "@keystoneui/react/bubble";

export default function BubbleReactionsDemo() {
  return (
    <div className="flex w-full max-w-md flex-col gap-8 pb-4">
      <Bubble>
        <BubbleContent>The refund went through, thank you!</BubbleContent>
        <BubbleReactions
          role="group"
          aria-label="Reactions: thumbs up 2, heart 1"
        >
          <span aria-hidden="true">👍 2</span>
          <span aria-hidden="true">❤️</span>
        </BubbleReactions>
      </Bubble>
    </div>
  );
}
