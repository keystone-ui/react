"use client";

import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import { Marker, MarkerContent, MarkerIcon } from "@keystoneui/react/marker";
import { Message, MessageContent } from "@keystoneui/react/message";
import { UserRound } from "lucide-react";

export default function MarkerDefault() {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Marker variant="separator">
        <MarkerContent>Today</MarkerContent>
      </Marker>
      <Message align="end">
        <MessageContent>
          <Bubble variant="default">
            <BubbleContent>
              My parcel says delivered but it isn't here.
            </BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Message>
        <MessageContent>
          <Bubble>
            <BubbleContent>
              Sorry about that. I'll pass you to someone who can open a claim.
            </BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Marker variant="separator">
        <MarkerIcon>
          <UserRound />
        </MarkerIcon>
        <MarkerContent>Handed to a person</MarkerContent>
      </Marker>
    </div>
  );
}
