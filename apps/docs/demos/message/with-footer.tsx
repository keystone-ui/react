"use client";

import { Avatar, AvatarFallback } from "@keystoneui/react/avatar";
import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import { Button } from "@keystoneui/react/button";
import { CopyButton } from "@keystoneui/react/copy-button";
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageHeader,
} from "@keystoneui/react/message";
import { RotateCcw, ThumbsDown, ThumbsUp } from "lucide-react";

const ANSWER =
  "Refunds reach the card in 3 to 5 working days. You'll get an email when it's sent.";

export default function MessageWithFooter() {
  return (
    <Message className="max-w-md">
      <MessageAvatar>
        <Avatar>
          <AvatarFallback>AG</AvatarFallback>
        </Avatar>
      </MessageAvatar>
      <MessageContent>
        <MessageHeader>
          Support agent <span className="font-normal">· 09:41</span>
        </MessageHeader>
        <Bubble>
          <BubbleContent>{ANSWER}</BubbleContent>
        </Bubble>
        <MessageFooter className="gap-0.5 px-1">
          <CopyButton
            aria-label="Copy message"
            size="icon-xs"
            value={ANSWER}
            variant="ghost"
          />
          <Button aria-label="Good answer" size="icon-xs" variant="ghost">
            <ThumbsUp />
          </Button>
          <Button aria-label="Bad answer" size="icon-xs" variant="ghost">
            <ThumbsDown />
          </Button>
          <Button aria-label="Regenerate" size="icon-xs" variant="ghost">
            <RotateCcw />
          </Button>
        </MessageFooter>
      </MessageContent>
    </Message>
  );
}
