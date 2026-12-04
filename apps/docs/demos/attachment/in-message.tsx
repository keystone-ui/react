"use client";

import {
  Attachment,
  AttachmentContent,
  AttachmentDescription,
  AttachmentFileIcon,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
} from "@keystoneui/react/attachment";
import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import { Message, MessageContent } from "@keystoneui/react/message";

export default function AttachmentInMessage() {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Message align="end">
        <MessageContent>
          <Attachment>
            <AttachmentMedia>
              <AttachmentFileIcon file={{ name: "statement-november.pdf" }} />
            </AttachmentMedia>
            <AttachmentContent>
              <AttachmentTitle>statement-november.pdf</AttachmentTitle>
              <AttachmentDescription>PDF · 1.2 MB</AttachmentDescription>
            </AttachmentContent>
            <AttachmentTrigger aria-label="Open statement-november.pdf" />
          </Attachment>
          <Bubble variant="default">
            <BubbleContent>I was charged twice, see line 14.</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Message>
        <MessageContent>
          <Bubble>
            <BubbleContent>
              Thanks. I can see both payments of €49.00 on 30 November.
            </BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
    </div>
  );
}
