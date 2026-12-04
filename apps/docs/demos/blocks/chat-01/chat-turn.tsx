"use client";

import {
  Attachment,
  AttachmentContent,
  AttachmentDescription,
  AttachmentFileIcon,
  AttachmentMedia,
  AttachmentTitle,
  formatFileSize,
} from "@keystoneui/react/attachment";
import { Avatar, AvatarFallback } from "@keystoneui/react/avatar";
import {
  Bubble,
  BubbleContent,
  BubbleReactions,
} from "@keystoneui/react/bubble";
import { Button } from "@keystoneui/react/button";
import { CopyButton } from "@keystoneui/react/copy-button";
import { Marker, MarkerContent } from "@keystoneui/react/marker";
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageHeader,
  MessageTyping,
  MessageTypingDots,
} from "@keystoneui/react/message";
import { MessageScrollerItem } from "@keystoneui/react/message-scroller";
import {
  RotateCcw as RotateCcwIcon,
  Sparkles as SparklesIcon,
  ThumbsUp as ThumbsUpIcon,
  User as UserIcon,
} from "lucide-react";

import {
  CHAT_ASSISTANT,
  type ChatFile,
  type ChatTurnEntry,
} from "./chat-thread-data";

export function ChatAssistantAvatar() {
  return (
    <Avatar>
      <AvatarFallback className="bg-primary text-primary-foreground">
        <SparklesIcon aria-hidden="true" className="size-4" />
      </AvatarFallback>
    </Avatar>
  );
}

function ChatFileCard({ file }: { file: ChatFile }) {
  return (
    // At most 16rem, and never wider than the message: with large text,
    // 16rem alone is wider than a phone.
    <Attachment className="max-w-[min(16rem,100%)]" size="sm">
      <AttachmentMedia>
        <AttachmentFileIcon file={file} />
      </AttachmentMedia>
      <AttachmentContent>
        <AttachmentTitle>{file.name}</AttachmentTitle>
        <AttachmentDescription>
          {formatFileSize(file.size)}
        </AttachmentDescription>
      </AttachmentContent>
    </Attachment>
  );
}

/**
 * Each file with a key that stays unique when two share a name, as two
 * pasted screenshots, both "image.png", do.
 */
function keyedFiles(files: ChatFile[]) {
  const seen = new Map<string, number>();
  return files.map((file) => {
    const times = seen.get(file.name) ?? 0;
    seen.set(file.name, times + 1);
    return {
      file,
      key: times === 0 ? file.name : `${file.name} (${times + 1})`,
    };
  });
}

interface ChatTurnProps {
  /** Show Retry: the last reply, while nothing is streaming. */
  canRetry: boolean;
  onRetry: () => void;
  onToggleLike: (id: string) => void;
  turn: ChatTurnEntry;
}

/**
 * One message: avatar, name and time, any files, the bubble, and under a
 * reply the copy, like and retry actions. A liked reply wears a reaction.
 */
export function ChatTurn({
  canRetry,
  onRetry,
  onToggleLike,
  turn,
}: ChatTurnProps) {
  const mine = turn.author === "me";

  return (
    <MessageScrollerItem messageId={turn.id} scrollAnchor={mine}>
      <Message align={mine ? "end" : "start"}>
        <MessageAvatar>
          {mine ? (
            <Avatar>
              <AvatarFallback>
                <UserIcon aria-hidden="true" className="size-4" />
              </AvatarFallback>
            </Avatar>
          ) : (
            <ChatAssistantAvatar />
          )}
        </MessageAvatar>
        <MessageContent>
          <MessageHeader>
            {mine ? "You" : CHAT_ASSISTANT.name}
            <time className="font-normal">{turn.time}</time>
          </MessageHeader>
          {turn.files ? (
            <div className="flex max-w-full flex-wrap gap-2 group-data-[align=end]/message:justify-end">
              {keyedFiles(turn.files).map(({ file, key }) => (
                <ChatFileCard file={file} key={key} />
              ))}
            </div>
          ) : null}
          {turn.text ? (
            <Bubble
              className={turn.liked ? "mb-3" : undefined}
              variant={mine ? "default" : "muted"}
            >
              <BubbleContent className="whitespace-pre-wrap">
                {turn.text}
              </BubbleContent>
              {turn.liked ? (
                <BubbleReactions aria-label="You liked this" role="img">
                  <span aria-hidden="true">👍</span>
                </BubbleReactions>
              ) : null}
            </Bubble>
          ) : null}
          {mine ? null : (
            <ChatReplyActions
              canRetry={canRetry}
              onRetry={onRetry}
              onToggleLike={onToggleLike}
              turn={turn}
            />
          )}
        </MessageContent>
      </Message>
    </MessageScrollerItem>
  );
}

/**
 * Copy, like and, on the last reply, retry. Hidden while the reply streams;
 * a stopped reply says so.
 */
function ChatReplyActions({
  canRetry,
  onRetry,
  onToggleLike,
  turn,
}: ChatTurnProps) {
  return (
    // "Stopped" wraps under the actions when large text leaves no room.
    <MessageFooter className="flex-wrap gap-0.5 px-1">
      {turn.state === "streaming" ? null : (
        <>
          <CopyButton
            aria-label="Copy message"
            size="icon-xs"
            value={turn.text}
          />
          <Button
            aria-label="Like"
            aria-pressed={turn.liked ?? false}
            onClick={() => onToggleLike(turn.id)}
            size="icon-xs"
            variant="ghost"
          >
            <ThumbsUpIcon
              aria-hidden="true"
              className={turn.liked ? "fill-current" : undefined}
            />
          </Button>
          {canRetry ? (
            <Button
              aria-label="Retry"
              onClick={onRetry}
              size="icon-xs"
              variant="ghost"
            >
              <RotateCcwIcon aria-hidden="true" />
            </Button>
          ) : null}
        </>
      )}
      {turn.state === "stopped" ? (
        <span className="ms-1 font-normal">Stopped</span>
      ) : null}
    </MessageFooter>
  );
}

/** The assistant's typing dots, in place of the reply that is coming. */
export function ChatTypingTurn() {
  return (
    <MessageScrollerItem>
      <Message>
        <MessageAvatar>
          <ChatAssistantAvatar />
        </MessageAvatar>
        <MessageContent>
          <MessageTyping
            aria-label={`${CHAT_ASSISTANT.name} is typing`}
            shimmer={false}
          >
            <MessageTypingDots />
          </MessageTyping>
        </MessageContent>
      </Message>
    </MessageScrollerItem>
  );
}

/** A day divider between the turns. */
export function ChatDayMarker({ label }: { label: string }) {
  return (
    <MessageScrollerItem>
      <Marker variant="separator">
        <MarkerContent className="text-xs">{label}</MarkerContent>
      </Marker>
    </MessageScrollerItem>
  );
}
