"use client";

import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "@keystoneui/react/combobox";
import { cn } from "@keystoneui/react/utils";
import { Plus as AddIcon } from "lucide-react";
import {
  type ReactNode,
  type RefObject,
  useCallback,
  useId,
  useRef,
  useState,
} from "react";
import { GradientAvatar } from "./lead-avatar";

/** Someone an email goes to. */
export interface Recipient {
  address: string;
  name?: string;
}

/**
 * One `@`, something on each side of it and a dot in the domain. It stops a
 * name typed without its address, not every address a server would refuse.
 */
const ADDRESS = /^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[^\s@<>(),;:".]+$/;
/** `Ana Ruiz <ana@example.com>` or `"Ruiz, Ana" <ana@example.com>`. */
const NAMED = /^(?:"([^"]*)"|([^<]*?))\s*<([^>]*)>$/;
const SPACE = /\s+/g;

export function isAddress(text: string): boolean {
  return ADDRESS.test(text);
}

/** Addresses are compared without case: `Ana@Example.com` is `ana@example.com`. */
export function sameAddress(a: Recipient, b: Recipient): boolean {
  return a.address.toLowerCase() === b.address.toLowerCase();
}

/** What a chip shows: the name, or the address when there is none. */
export function recipientLabel(recipient: Recipient): string {
  return recipient.name ?? recipient.address;
}

/** As it would be typed: `Ana Ruiz <ana@example.com>`. */
export function formatRecipient(recipient: Recipient): string {
  return recipient.name
    ? `${recipient.name} <${recipient.address}>`
    : recipient.address;
}

/** Where commas and semicolons outside double quotes split `text`. */
function splitList(text: string): string[] {
  const parts: string[] = [];
  let quoted = false;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      quoted = !quoted;
    } else if (!quoted && (char === "," || char === ";")) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

/**
 * Recipients from typed or pasted text, as an email client's To line holds
 * them: `Ana Ruiz <ana@example.com>, bo@example.com; "Lee, Kim" <kim@example.com>`.
 * Each address appears once, whatever its case.
 */
export function parseRecipients(text: string): Recipient[] {
  const found: Recipient[] = [];
  for (const part of splitList(text)) {
    const trimmed = part.trim().replace(SPACE, " ");
    if (!trimmed) {
      continue;
    }
    const named = NAMED.exec(trimmed);
    const name = named ? (named[1] ?? named[2]).trim() : "";
    const recipient: Recipient = named
      ? { address: named[3].trim(), ...(name ? { name } : {}) }
      : { address: trimmed };
    if (!found.some((other) => sameAddress(other, recipient))) {
      found.push(recipient);
    }
  }
  return found;
}

/** `list` with `added` after it, leaving out addresses already in it. */
function withAdded(list: Recipient[], added: Recipient[]): Recipient[] {
  const next = [...list];
  for (const recipient of added) {
    if (!next.some((other) => sameAddress(other, recipient))) {
      next.push(recipient);
    }
  }
  return next;
}

/** True when `text` holds a comma or semicolon outside double quotes. */
function hasSeparator(text: string): boolean {
  return splitList(text).length > 1;
}

/**
 * A recipient: ComboboxChip's pill (it pads for the avatar itself) with a
 * hairline border and body-size text, so a name reads like the subject
 * beside it. The remove button keeps its fill before hover, so the X is easy
 * to find in a row of names.
 */
const RECIPIENT_CHIP = "gap-1.5 border bg-muted/50 font-normal text-sm";
const RECIPIENT_REMOVE =
  "bg-foreground/10 text-muted-foreground hover:bg-foreground/20 hover:text-foreground active:bg-foreground/20 active:text-foreground dark:active:bg-foreground/20 dark:hover:bg-foreground/20";

export interface RecipientFieldProps {
  /** Focuses the field from outside, as the Cc/Bcc button does. */
  inputRef?: RefObject<HTMLInputElement | null>;
  /** The row's label: `To`, `Cc` or `Bcc`. */
  label: string;
  onChange: (next: Recipient[]) => void;
  /** People to suggest as an address or a name is typed. */
  suggestions: Recipient[];
  /** Shown at the end of the row, such as a Cc/Bcc button. */
  trailing?: ReactNode;
  value: Recipient[];
}

/**
 * A To, Cc or Bcc row of an email composer, as combobox chips. Typing
 * suggests people by name or address. Enter picks the highlighted one, or
 * adds what's typed when nobody matches. A comma, a semicolon or leaving the
 * field adds what's typed, and a pasted list (`Ana Ruiz <ana@example.com>,
 * bo@example.com`) becomes a chip each. Backspace in an empty field removes
 * the last chip. A chip that isn't an address is underlined in red; pressing
 * it puts it back in the field to fix.
 */
export function RecipientField({
  inputRef,
  label,
  onChange,
  suggestions,
  trailing,
  value,
}: RecipientFieldProps) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const anchor = useComboboxAnchor();
  const inputId = useId();
  const ownInput = useRef<HTMLInputElement | null>(null);
  const attachInput = useCallback(
    (input: HTMLInputElement | null) => {
      ownInput.current = input;
      if (inputRef) {
        inputRef.current = input;
      }
    },
    [inputRef]
  );

  const query = text.trim().toLowerCase();
  // Everyone not yet chosen, narrowed by what's typed: an empty field lists
  // them all, so a click or ArrowDown shows who can be added.
  const matches = suggestions.filter(
    (person) =>
      !value.some((chosen) => sameAddress(chosen, person)) &&
      (!query ||
        person.address.toLowerCase().includes(query) ||
        person.name?.toLowerCase().includes(query))
  );
  // Free entry: what's typed joins the list as one more item, so Enter can
  // pick it like a suggestion when nobody matches exactly.
  const [typed] = parseRecipients(text);
  const isKnown = (recipient: Recipient) =>
    suggestions.some((person) => sameAddress(person, recipient));
  const items =
    typed &&
    !isKnown(typed) &&
    !value.some((chosen) => sameAddress(chosen, typed))
      ? [...matches, typed]
      : matches;

  const add = (added: Recipient[]) => {
    const next = withAdded(value, added);
    if (next.length > value.length) {
      onChange(next);
    }
  };

  const commit = () => {
    add(parseRecipients(text));
    setText("");
  };

  const edit = (recipient: Recipient) => {
    onChange(value.filter((chosen) => chosen !== recipient));
    setText(formatRecipient(recipient));
    ownInput.current?.focus();
  };

  return (
    <div className="flex min-h-10 shrink-0 items-center gap-3 border-b px-4">
      <label className="w-14 shrink-0 text-muted-foreground" htmlFor={inputId}>
        {label}
      </label>
      <Combobox
        autoHighlight
        filter={null}
        inputValue={text}
        isItemEqualToValue={sameAddress}
        items={items}
        itemToStringLabel={formatRecipient}
        multiple
        onOpenChange={setOpen}
        onInputValueChange={(next, { isItemPress, reason }) => {
          // Picking an item clears the field itself, in onValueChange.
          if (reason === "item-press" || isItemPress) {
            return;
          }
          // The combobox clears the field as its list closes. Leaving the
          // field (Tab, a press elsewhere) adds what was typed, since blur
          // runs after the clear; any other close (Escape, the list emptying
          // mid-word) keeps it.
          if (next === "" && text.trim() && reason !== "input-change") {
            if (reason === "focus-out" || reason === "outside-press") {
              commit();
            }
            return;
          }
          // Typed or pasted: everything up to the last separator becomes
          // chips at once, and the rest stays to type on.
          if (hasSeparator(next)) {
            const parts = splitList(next);
            const rest = parts.pop() ?? "";
            add(parseRecipients(parts.join(",")));
            setText(rest.trimStart());
            return;
          }
          setText(next.trimStart());
        }}
        onValueChange={(next) => {
          onChange(withAdded([], next as Recipient[]));
          setText("");
        }}
        // An empty list stays closed: open, it would hide the rest of the
        // form from assistive technology with nothing to pick.
        open={open && items.length > 0}
        value={value}
      >
        <ComboboxChips
          className="min-h-10 min-w-0 flex-1 gap-1 rounded-none border-0 bg-transparent px-0 py-1.5 shadow-none focus-within:border-0 focus-within:ring-0 has-data-[slot=combobox-chip]:px-0"
          ref={anchor}
        >
          <ComboboxValue>
            {(chosen: Recipient[]) => (
              <>
                {chosen.map((recipient) => {
                  const valid = isAddress(recipient.address);
                  return (
                    <ComboboxChip
                      className={cn(RECIPIENT_CHIP, !valid && "ps-2.5")}
                      key={recipient.address.toLowerCase()}
                      removeClassName={RECIPIENT_REMOVE}
                    >
                      {valid ? (
                        <GradientAvatar
                          seed={recipientLabel(recipient)}
                          size="xs"
                        />
                      ) : null}
                      {valid ? (
                        <span className="min-w-0 truncate">
                          {recipientLabel(recipient)}
                        </span>
                      ) : (
                        // Pressed, it goes back in the field to fix.
                        <button
                          aria-label={`${recipientLabel(recipient)}, not an email address`}
                          className="min-w-0 cursor-pointer truncate underline decoration-destructive decoration-wavy underline-offset-4"
                          onClick={() => edit(recipient)}
                          tabIndex={-1}
                          type="button"
                        >
                          {recipientLabel(recipient)}
                        </button>
                      )}
                    </ComboboxChip>
                  );
                })}
                <ComboboxChipsInput
                  autoCapitalize="off"
                  autoComplete="off"
                  autoCorrect="off"
                  className="h-6 min-w-12 bg-transparent"
                  id={inputId}
                  // A phone's keyboard for addresses, with @ on it.
                  inputMode="email"
                  onBlur={(event) => {
                    const next = event.relatedTarget as HTMLElement | null;
                    if (!next?.closest("[data-slot=combobox-content]")) {
                      commit();
                    }
                  }}
                  onKeyDown={(event) => {
                    // Enter while an input method is composing confirms the
                    // composition, not the address.
                    if (event.nativeEvent.isComposing) {
                      return;
                    }
                    if (event.key === "Enter" && items.length === 0 && text) {
                      event.preventDefault();
                      commit();
                    }
                  }}
                  ref={attachInput}
                  spellCheck={false}
                />
              </>
            )}
          </ComboboxValue>
        </ComboboxChips>
        <ComboboxContent anchor={anchor} className="min-w-64">
          <ComboboxList>
            {(person: Recipient) => (
              <ComboboxItem
                className="h-auto min-h-8 py-1.5"
                key={person.address.toLowerCase()}
                value={person}
              >
                {isKnown(person) ? (
                  <span className="flex min-w-0 items-center gap-2">
                    <GradientAvatar seed={recipientLabel(person)} size="sm" />
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate">{recipientLabel(person)}</span>
                      {person.name ? (
                        <span className="truncate text-muted-foreground text-xs">
                          {person.address}
                        </span>
                      ) : null}
                    </span>
                  </span>
                ) : (
                  <span className="flex min-w-0 items-center gap-2">
                    <AddIcon aria-hidden className="size-3.5" />
                    <span className="truncate">
                      Add “{formatRecipient(person)}”
                    </span>
                  </span>
                )}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      {trailing}
    </div>
  );
}
