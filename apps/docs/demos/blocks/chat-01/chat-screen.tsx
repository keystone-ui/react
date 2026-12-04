"use client";

// Adapted from shadcn/ui's Chat recipe (MIT): the thread shape, your message
// as the scroll anchor and the reply streaming under it. Keystone replaces the
// AI SDK with a local timer and adds avatars, files, actions and suggestions.

import { Button } from "@keystoneui/react/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@keystoneui/react/empty";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@keystoneui/react/message-scroller";
import {
  PromptInput,
  PromptInputAttachButton,
  PromptInputAttachments,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptInputTools,
} from "@keystoneui/react/prompt-input";
import { Suggestion, Suggestions } from "@keystoneui/react/suggestions";
import {
  MessageCircleDashed as MessageCircleDashedIcon,
  SquarePen as SquarePenIcon,
} from "lucide-react";

import { CHAT_ASSISTANT, CHAT_SUGGESTIONS } from "./chat-thread-data";
import {
  ChatAssistantAvatar,
  ChatDayMarker,
  ChatTurn,
  ChatTypingTurn,
} from "./chat-turn";
import { useChatThread } from "./use-chat-thread";

/**
 * A full chat screen: a header, the thread and the prompt. The thread opens
 * at the latest message, follows a streaming reply while you are at the
 * bottom, and keeps your place when earlier messages load above.
 */
export function ChatScreen() {
  const thread = useChatThread();
  const empty = thread.entries.length === 0;
  const busy = thread.status !== "ready";
  const last = thread.entries.at(-1);

  return (
    <div className="flex h-full min-h-0 flex-col bg-background text-foreground">
      {/* With large text on a phone, New chat moves under the name rather
          than push past the edge; the name and role keep their text as a
          title where they cut. */}
      <header className="flex min-h-14 shrink-0 flex-wrap items-center gap-3 border-b px-4 py-2">
        <ChatAssistantAvatar />
        <div className="min-w-24 flex-1 basis-0">
          <h1
            className="truncate font-medium text-sm"
            title={CHAT_ASSISTANT.name}
          >
            {CHAT_ASSISTANT.name}
          </h1>
          <p
            className="truncate text-muted-foreground text-xs"
            title={CHAT_ASSISTANT.role}
          >
            {CHAT_ASSISTANT.role}
          </p>
        </div>
        <Button
          disabled={empty}
          onClick={thread.reset}
          size="sm"
          variant="outline"
        >
          <SquarePenIcon aria-hidden="true" />
          New chat
        </Button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col">
        {empty ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <MessageCircleDashedIcon aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>How can I help with billing?</EmptyTitle>
              <EmptyDescription>
                Ask about a charge, an invoice or your plan, or start from a
                suggestion below.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <MessageScrollerProvider autoScroll>
            <MessageScroller>
              <MessageScrollerViewport
                aria-label={`Conversation with ${CHAT_ASSISTANT.name}`}
              >
                {/* Outside the content, so earlier messages become its first
                    children and the scroller keeps your place. */}
                {thread.hasEarlier ? (
                  <div className="flex justify-center px-4 pt-4">
                    <Button
                      onClick={thread.loadEarlier}
                      size="xs"
                      variant="ghost"
                    >
                      Load earlier messages
                    </Button>
                  </div>
                ) : null}
                <MessageScrollerContent
                  aria-busy={busy}
                  className="mx-auto h-auto min-h-0 w-full max-w-3xl gap-5 px-4 pt-4 pb-6"
                >
                  {thread.entries.map((entry) =>
                    entry.kind === "day" ? (
                      <ChatDayMarker key={entry.id} label={entry.label} />
                    ) : (
                      <ChatTurn
                        canRetry={
                          !busy &&
                          entry === last &&
                          entry.author === "assistant"
                        }
                        key={entry.id}
                        onRetry={thread.retry}
                        onToggleLike={thread.toggleLike}
                        turn={entry}
                      />
                    )
                  )}
                  {thread.status === "submitted" ? <ChatTypingTurn /> : null}
                </MessageScrollerContent>
              </MessageScrollerViewport>
              <MessageScrollerButton />
            </MessageScroller>
          </MessageScrollerProvider>
        )}
      </div>

      <footer className="shrink-0 px-4 pt-2 pb-[max(--spacing(4),env(safe-area-inset-bottom))]">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-3">
          {empty ? (
            <Suggestions onSelect={(text) => thread.send(text)}>
              {CHAT_SUGGESTIONS.map((text) => (
                <Suggestion key={text} suggestion={text} />
              ))}
            </Suggestions>
          ) : null}
          <PromptInput
            maxFiles={4}
            onStop={thread.stop}
            onSubmit={({ files, text }) => thread.send(text, files)}
            status={thread.status}
          >
            <PromptInputAttachments />
            <PromptInputTextarea
              placeholder={`Message ${CHAT_ASSISTANT.name}`}
            />
            <PromptInputToolbar>
              <PromptInputTools>
                <PromptInputAttachButton />
              </PromptInputTools>
              <PromptInputSubmit />
            </PromptInputToolbar>
          </PromptInput>
        </div>
      </footer>
    </div>
  );
}
