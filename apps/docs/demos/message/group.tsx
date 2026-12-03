"use client";

import { Avatar, AvatarFallback } from "@keystoneui/react/avatar";
import { Bubble, BubbleContent, BubbleGroup } from "@keystoneui/react/bubble";
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageGroup,
} from "@keystoneui/react/message";

export default function MessageGroupDemo() {
  return (
    <MessageGroup className="w-full max-w-md">
      <Message align="end">
        <MessageAvatar>
          <Avatar size="sm">
            <AvatarFallback>MK</AvatarFallback>
          </Avatar>
        </MessageAvatar>
        <MessageContent>
          <BubbleGroup>
            <Bubble variant="default">
              <BubbleContent>
                Hi, I was charged twice for one order.
              </BubbleContent>
            </Bubble>
            <Bubble variant="default">
              <BubbleContent>It's order 4821, from last Sunday.</BubbleContent>
            </Bubble>
          </BubbleGroup>
          <MessageFooter>Read 09:40</MessageFooter>
        </MessageContent>
      </Message>
    </MessageGroup>
  );
}
