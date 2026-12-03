"use client";

import { Avatar, AvatarFallback } from "@keystoneui/react/avatar";
import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageHeader,
} from "@keystoneui/react/message";

export default function MessageDefault() {
  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <Message>
        <MessageAvatar>
          <Avatar>
            <AvatarFallback>AG</AvatarFallback>
          </Avatar>
        </MessageAvatar>
        <MessageContent>
          <MessageHeader>Support agent</MessageHeader>
          <Bubble>
            <BubbleContent>
              I found order 4821. The card was charged twice on 30 November, so
              I can refund the second payment of €49.00.
            </BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Message align="end">
        <MessageContent>
          <Bubble variant="default">
            <BubbleContent>Yes please, refund it.</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
    </div>
  );
}
