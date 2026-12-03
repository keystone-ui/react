"use client";

import { Bubble, BubbleContent } from "@keystoneui/react/bubble";

export default function BubbleVariants() {
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <Bubble align="end" variant="default">
        <BubbleContent>Default: the current user's messages</BubbleContent>
      </Bubble>
      <Bubble variant="muted">
        <BubbleContent>Muted: replies from people and agents</BubbleContent>
      </Bubble>
      <Bubble variant="secondary">
        <BubbleContent>Secondary: a quieter fill</BubbleContent>
      </Bubble>
      <Bubble variant="outline">
        <BubbleContent>Outline: on a busy or tinted surface</BubbleContent>
      </Bubble>
      <Bubble variant="destructive">
        <BubbleContent>Destructive: the message failed to send</BubbleContent>
      </Bubble>
      <Bubble variant="ghost">
        <BubbleContent>
          Ghost: no box, full width, for long assistant answers that read like a
          document.
        </BubbleContent>
      </Bubble>
    </div>
  );
}
