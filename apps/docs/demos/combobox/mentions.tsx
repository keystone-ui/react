"use client";

import { Avatar, AvatarFallback } from "@keystoneui/react/avatar";
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@keystoneui/react/combobox";
import { Field, FieldDescription, FieldLabel } from "@keystoneui/react/field";
import { InputGroupTextarea } from "@keystoneui/react/input-group";
import { useRef, useState } from "react";

interface Member {
  handle: string;
  name: string;
}

const members: Member[] = [
  { handle: "ana", name: "Ana Ruiz" },
  { handle: "bo", name: "Bo Chen" },
  { handle: "kim", name: "Kim Lee" },
  { handle: "research", name: "Research agent" },
];

/** An `@` at the start or after a space, then the word being typed. A space
 * ends it, so the list closes. */
const MENTION = /(?:^|\s)@([^\s@]*)$/;
const WORDS = /\s+/;

/** `Ana Ruiz` is AR. */
function initials(member: Member) {
  return member.name
    .split(WORDS)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

/** Where the `@` being typed starts, and what follows it, before `caret`. */
function mentionAt(text: string, caret: number) {
  const match = MENTION.exec(text.slice(0, caret));
  if (!match) {
    return null;
  }
  return { query: match[1], start: caret - match[1].length - 1 };
}

/** Where the caret sits inside `textarea`, from its top-left corner: a copy
 * of the textarea, laid out the same, with a marker at the caret. */
function caretPoint(textarea: HTMLTextAreaElement, index: number) {
  const style = getComputedStyle(textarea);
  const mirror = document.createElement("div");
  for (const name of [
    "boxSizing",
    "width",
    "padding",
    "border",
    "font",
    "letterSpacing",
    "lineHeight",
    "textTransform",
    "wordSpacing",
    "tabSize",
  ] as const) {
    mirror.style[name] = style[name];
  }
  mirror.style.position = "absolute";
  mirror.style.visibility = "hidden";
  mirror.style.whiteSpace = "pre-wrap";
  mirror.style.overflowWrap = "break-word";
  mirror.textContent = textarea.value.slice(0, index);
  const marker = document.createElement("span");
  marker.textContent = "\u200b";
  mirror.append(marker);
  document.body.append(mirror);
  const point = {
    height: marker.offsetHeight,
    left: textarea.offsetLeft + marker.offsetLeft - textarea.scrollLeft,
    top: textarea.offsetTop + marker.offsetTop - textarea.scrollTop,
  };
  mirror.remove();
  return point;
}

export default function ComboboxMentions() {
  const [text, setText] = useState("");
  const [mention, setMention] = useState<{
    query: string;
    start: number;
  } | null>(null);
  const [caret, setCaret] = useState({ height: 0, left: 0, top: 0 });
  // The textarea, found in the field: ComboboxInput's ref is typed for an
  // input. The marker is where the list opens, at the @.
  const field = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const highlighted = useRef<Member | undefined>(undefined);
  const textarea = () => field.current?.querySelector("textarea") ?? null;

  // The @ a pick or Escape closed the list for, so typing on after it
  // doesn't open the list again.
  const [closedAt, setClosedAt] = useState<number | null>(null);

  const query = mention?.query.toLowerCase() ?? "";
  // A handle from its start, a name anywhere: `@ruiz` is Ana Ruiz.
  const items = mention
    ? members.filter(
        (member) =>
          member.handle.startsWith(query) ||
          member.name.toLowerCase().includes(query)
      )
    : [];

  /** Reads the `@` before the caret again, after typing or moving it. */
  const follow = (next: string) => {
    const element = textarea();
    let found = mentionAt(next, element?.selectionStart ?? next.length);
    if (found?.query === "") {
      // A fresh @, or the text after it deleted: the list may open again.
      setClosedAt(null);
    } else if (found && found.start === closedAt) {
      found = null;
    }
    setMention(found);
    if (element && found) {
      setCaret(caretPoint(element, found.start));
    }
  };

  const insert = (member: Member) => {
    if (!mention) {
      return;
    }
    const end = textarea()?.selectionStart ?? text.length;
    const inserted = `@${member.handle} `;
    const next = text.slice(0, mention.start) + inserted + text.slice(end);
    setText(next);
    setClosedAt(mention.start);
    setMention(null);
    const at = mention.start + inserted.length;
    requestAnimationFrame(() => textarea()?.setSelectionRange(at, at));
  };

  return (
    <Field className="w-full max-w-md">
      <FieldLabel>Message</FieldLabel>
      <div className="relative" ref={field}>
        <Combobox
          autoHighlight
          filter={null}
          inputValue={text}
          items={items}
          itemToStringLabel={(member: Member) => `@${member.handle}`}
          onInputValueChange={(next, { reason }) => {
            // Only typing changes the message: a pick inserts in onValueChange,
            // and closing the list leaves the text as it is.
            if (reason !== "input-change") {
              return;
            }
            setText(next);
            follow(next);
          }}
          onItemHighlighted={(member) => {
            highlighted.current = member;
          }}
          onOpenChange={(open) => {
            // Escape or a press elsewhere closes the list and keeps the text.
            if (!open) {
              if (mention) {
                setClosedAt(mention.start);
              }
              setMention(null);
            }
          }}
          onValueChange={(member) => {
            if (member) {
              insert(member as Member);
            }
          }}
          open={items.length > 0}
          value={null}
        >
          <ComboboxInput
            onClick={() => follow(text)}
            onKeyDown={(event) => {
              // Tab picks the highlighted person, as in chat apps; with the
              // list closed it moves focus on as usual.
              if (
                event.key === "Tab" &&
                !event.shiftKey &&
                items.length > 0 &&
                highlighted.current
              ) {
                event.preventDefault();
                insert(highlighted.current);
              }
            }}
            onKeyUp={(event) => {
              if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                follow(text);
              }
            }}
            placeholder="Type @ to mention someone"
            render={<InputGroupTextarea rows={3} />}
            showTrigger={false}
          />
          <span
            aria-hidden
            className="pointer-events-none absolute w-px"
            ref={marker}
            style={{ height: caret.height, left: caret.left, top: caret.top }}
          />
          <ComboboxContent anchor={marker} className="w-64">
            <ComboboxList>
              {(member: Member) => (
                <ComboboxItem
                  className="h-auto py-1.5"
                  key={member.handle}
                  value={member}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Avatar aria-hidden size="sm">
                      <AvatarFallback>{initials(member)}</AvatarFallback>
                    </Avatar>
                    <span className="flex min-w-0 flex-col">
                      <span>{member.name}</span>
                      <span className="text-muted-foreground text-xs">
                        @{member.handle}
                      </span>
                    </span>
                  </span>
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </div>
      <FieldDescription>
        Pick with the arrow keys and Enter or Tab, or click. The mention goes
        into the text where you typed the @.
      </FieldDescription>
    </Field>
  );
}
