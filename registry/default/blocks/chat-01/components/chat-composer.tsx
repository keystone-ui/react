"use client";

import { type ReactNode, useRef, useState } from "react";
import {
  CHAT_COMMANDS,
  CHAT_PEOPLE,
  type ChatCommand,
  type ChatPerson,
} from "@/components/chat-thread-data";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Combobox,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import {
  PromptInput,
  PromptInputAttachButton,
  PromptInputAttachments,
  type PromptInputStatus,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptInputTools,
} from "@/components/ui/prompt-input";

/** `@` at the start or after a space, then the word being typed. */
const MENTION = /(?:^|\s)@([^\s@]*)$/;
/** `/` as the first character of the message, then the word being typed. */
const COMMAND = /^\/([^\s/]*)$/;
const WORDS = /\s+/;

interface Trigger {
  kind: "command" | "mention";
  query: string;
  start: number;
}
type Choice =
  | { kind: "command"; command: ChatCommand }
  | { kind: "mention"; person: ChatPerson };

/** The `@` or `/` the caret is in, if any. */
function triggerAt(text: string, caret: number): Trigger | null {
  const before = text.slice(0, caret);
  const command = COMMAND.exec(before);
  if (command) {
    return { kind: "command", query: command[1], start: 0 };
  }
  const mention = MENTION.exec(before);
  if (mention) {
    return {
      kind: "mention",
      query: mention[1],
      start: before.length - mention[1].length - 1,
    };
  }
  return null;
}

function choicesFor(trigger: Trigger | null): Choice[] {
  if (!trigger) {
    return [];
  }
  const query = trigger.query.toLowerCase();
  if (trigger.kind === "command") {
    return CHAT_COMMANDS.filter(
      (command) =>
        command.id.startsWith(query) ||
        command.name.toLowerCase().includes(query)
    ).map((command) => ({ command, kind: "command" }));
  }
  return CHAT_PEOPLE.filter(
    (person) =>
      person.handle.startsWith(query) ||
      person.name.toLowerCase().includes(query)
  ).map((person) => ({ kind: "mention", person }));
}

const keyOf = (choice: Choice) =>
  choice.kind === "command"
    ? `/${choice.command.id}`
    : `@${choice.person.handle}`;

function initials(name: string) {
  return name
    .split(WORDS)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function ChoiceRow({
  description,
  media,
  name,
}: {
  description: string;
  media: ReactNode;
  name: string;
}) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      {media}
      <span className="shrink-0">{name}</span>
      <span className="min-w-0 truncate text-muted-foreground">
        {description}
      </span>
    </span>
  );
}

interface ChatComposerProps {
  onNewChat: () => void;
  onSend: (text: string, files: File[]) => void;
  onStop: () => void;
  placeholder: string;
  status: PromptInputStatus;
}

/**
 * The prompt, with two menus over it: `@` mentions a teammate where you type
 * it, and `/` at the start of the message runs a command. The menu opens
 * above the prompt at its width; Enter, Tab or a click picks, Escape closes
 * it and keeps the text, and with the menu closed Enter sends.
 */
export function ChatComposer({
  onNewChat,
  onSend,
  onStop,
  placeholder,
  status,
}: ChatComposerProps) {
  const [text, setText] = useState("");
  const [trigger, setTrigger] = useState<Trigger | null>(null);
  // The `@` or `/` a pick or Escape closed the menu for, so typing on after
  // it doesn't open the menu again.
  const [closedAt, setClosedAt] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const attach = useRef<HTMLButtonElement>(null);
  const highlighted = useRef<Choice | undefined>(undefined);
  const textarea = () => form.current?.querySelector("textarea") ?? null;

  const choices = choicesFor(trigger);

  /** Reads the trigger before the caret again, after typing or moving it. */
  const follow = (next: string) => {
    let found = triggerAt(next, textarea()?.selectionStart ?? next.length);
    const at = found ? `${found.kind}:${found.start}` : null;
    if (found?.query === "") {
      // A fresh `@` or `/`, or the text after it deleted: it may open again.
      setClosedAt(null);
    } else if (at === closedAt) {
      found = null;
    }
    setTrigger(found);
  };

  /** Puts `insert` in place of the trigger and the caret after it. */
  const replaceTrigger = (insert: string) => {
    if (!trigger) {
      return;
    }
    const element = textarea();
    const end = element?.selectionStart ?? text.length;
    const next = text.slice(0, trigger.start) + insert + text.slice(end);
    const caret = trigger.start + insert.length;
    setText(next);
    requestAnimationFrame(() => {
      element?.focus();
      element?.setSelectionRange(caret, caret);
    });
  };

  const pick = (choice: Choice) => {
    if (!trigger) {
      return;
    }
    setClosedAt(`${trigger.kind}:${trigger.start}`);
    setTrigger(null);
    if (choice.kind === "mention") {
      replaceTrigger(`@${choice.person.handle} `);
      return;
    }
    const { command } = choice;
    if (command.action === "attach") {
      replaceTrigger("");
      attach.current?.click();
    } else if (command.action === "new-chat") {
      setText("");
      onNewChat();
    } else {
      replaceTrigger(command.prompt);
    }
  };

  return (
    <PromptInput
      maxFiles={4}
      onStop={onStop}
      onSubmit={({ files, text: message }) => onSend(message, files)}
      onValueChange={(next) => {
        setText(next);
        if (next === "") {
          setTrigger(null);
        }
      }}
      ref={form}
      status={status}
      value={text}
    >
      <PromptInputAttachments />
      <Combobox
        autoHighlight
        filter={null}
        inputValue={text}
        items={choices}
        itemToStringLabel={keyOf}
        onInputValueChange={(next, { reason }) => {
          // Only typing changes the message: a pick replaces the trigger in
          // onValueChange, and closing the menu leaves the text as it is.
          if (reason === "input-change") {
            follow(next);
          }
        }}
        onItemHighlighted={(choice) => {
          highlighted.current = choice;
        }}
        onOpenChange={(open) => {
          if (!open) {
            if (trigger) {
              setClosedAt(`${trigger.kind}:${trigger.start}`);
            }
            setTrigger(null);
          }
        }}
        onValueChange={(choice) => {
          if (choice) {
            pick(choice as Choice);
          }
        }}
        open={choices.length > 0}
        value={null}
      >
        {/* The bare combobox input, rendering the prompt's own textarea: it
            keeps sending on Enter, growing and taking pasted files, and is a
            combobox only while its menu is open. */}
        <ComboboxChipsInput
          className="min-w-0"
          onClick={() => follow(text)}
          onKeyDown={(event) => {
            // Tab picks, as in chat apps; with the menu closed it moves on.
            if (
              event.key === "Tab" &&
              !event.shiftKey &&
              choices.length > 0 &&
              highlighted.current
            ) {
              event.preventDefault();
              pick(highlighted.current);
            }
          }}
          onKeyUp={(event) => {
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              follow(text);
            }
          }}
          render={<PromptInputTextarea placeholder={placeholder} />}
        />
        <ComboboxContent anchor={form} side="top" sideOffset={8}>
          <ComboboxList
            aria-label={trigger?.kind === "command" ? "Commands" : "People"}
          >
            {(choice: Choice) => (
              <ComboboxItem
                className="h-auto py-2"
                key={keyOf(choice)}
                value={choice}
              >
                {choice.kind === "mention" ? (
                  <ChoiceRow
                    description={choice.person.role}
                    media={
                      <Avatar aria-hidden size="xs">
                        <AvatarFallback>
                          {initials(choice.person.name)}
                        </AvatarFallback>
                      </Avatar>
                    }
                    name={choice.person.name}
                  />
                ) : (
                  <ChoiceRow
                    description={choice.command.description}
                    media={<choice.command.icon aria-hidden="true" />}
                    name={choice.command.name}
                  />
                )}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <PromptInputToolbar>
        <PromptInputTools>
          <PromptInputAttachButton ref={attach} />
        </PromptInputTools>
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
  );
}
