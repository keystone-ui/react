"use client";

import { Avatar, AvatarFallback } from "@keystoneui/react/avatar";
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
import { Field, FieldDescription, FieldLabel } from "@keystoneui/react/field";
import { useState } from "react";

interface Recipient {
  address: string;
  name?: string;
}

const contacts: Recipient[] = [
  { address: "ana.ruiz@example.com", name: "Ana Ruiz" },
  { address: "bo.chen@example.com", name: "Bo Chen" },
  { address: "kim.lee@example.com", name: "Kim Lee" },
  { address: "sam.okafor@example.com", name: "Sam Okafor" },
];

const ADDRESS = /^[^\s@<>(),;]+@[^\s@<>(),;]+\.[^\s@<>(),;.]+$/;
const NAMED = /^(.*?)\s*<([^>]*)>$/;
const SEPARATOR = /[,;]/;
const WORDS = /\s+/;

/** `Ana Ruiz` is AR; an address without a name, its first letter. */
function initials(recipient: Recipient) {
  const words = (recipient.name ?? recipient.address).split(WORDS);
  return words
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

/** Initials in a circle. The name sits beside it, so it is hidden from
 * assistive technology. ComboboxChip pads for it at its start. */
function Initials({
  recipient,
  size,
}: {
  recipient: Recipient;
  size: "xs" | "sm";
}) {
  return (
    <Avatar aria-hidden size={size}>
      <AvatarFallback>{initials(recipient)}</AvatarFallback>
    </Avatar>
  );
}

const same = (a: Recipient, b: Recipient) =>
  a.address.toLowerCase() === b.address.toLowerCase();

/** `Ana Ruiz <ana@example.com>, bo@example.com` as one recipient each. */
function parse(text: string): Recipient[] {
  return text
    .split(SEPARATOR)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const named = NAMED.exec(part);
      return named
        ? { address: named[2].trim(), name: named[1].trim() || undefined }
        : { address: part };
    });
}

/** `list` with `added` after it, each address once whatever its case. */
function withAdded(list: Recipient[], added: Recipient[]) {
  const next = [...list];
  for (const recipient of added) {
    if (!next.some((other) => same(other, recipient))) {
      next.push(recipient);
    }
  }
  return next;
}

export default function ComboboxEmailRecipients() {
  const [value, setValue] = useState<Recipient[]>([contacts[0]]);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const anchor = useComboboxAnchor();

  const query = text.trim().toLowerCase();
  const items = contacts.filter(
    (person) =>
      !value.some((chosen) => same(chosen, person)) &&
      (person.address.includes(query) ||
        person.name?.toLowerCase().includes(query))
  );

  const commit = (typed: string) => {
    setValue((current) => withAdded(current, parse(typed)));
    setText("");
  };

  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>To</FieldLabel>
      <Combobox
        filter={null}
        inputValue={text}
        isItemEqualToValue={same}
        items={items}
        itemToStringLabel={(person: Recipient) => person.address}
        multiple
        onInputValueChange={(next, { isItemPress, reason }) => {
          if (reason === "item-press" || isItemPress) {
            return;
          }
          // The combobox clears the field as its list closes. Leaving the
          // field (Tab, a press elsewhere) adds what was typed; any other
          // close, such as the list emptying mid-word, keeps it.
          if (next === "" && text.trim() && reason !== "input-change") {
            if (reason === "focus-out" || reason === "outside-press") {
              commit(text);
            }
            return;
          }
          // A comma or a semicolon, typed or pasted, turns what's before it
          // into chips.
          const cut = Math.max(next.lastIndexOf(","), next.lastIndexOf(";"));
          if (cut >= 0) {
            commit(next.slice(0, cut));
            setText(next.slice(cut + 1).trimStart());
            return;
          }
          setText(next);
        }}
        onOpenChange={setOpen}
        onValueChange={(next) => {
          setValue(withAdded([], next as Recipient[]));
          setText("");
        }}
        // An empty list stays closed rather than covering the form.
        open={open && items.length > 0}
        value={value}
      >
        <ComboboxChips ref={anchor}>
          <ComboboxValue>
            {(chosen: Recipient[]) => (
              <>
                {chosen.map((recipient) => {
                  const valid = ADDRESS.test(recipient.address);
                  return (
                    <ComboboxChip
                      className={
                        valid
                          ? undefined
                          : "text-destructive underline decoration-wavy"
                      }
                      key={recipient.address.toLowerCase()}
                    >
                      {valid ? (
                        <Initials recipient={recipient} size="xs" />
                      ) : null}
                      {recipient.name ?? recipient.address}
                      {valid ? null : (
                        <span className="sr-only">
                          {" "}
                          is not an email address
                        </span>
                      )}
                    </ComboboxChip>
                  );
                })}
                <ComboboxChipsInput
                  autoComplete="off"
                  inputMode="email"
                  onBlur={() => {
                    if (text.trim()) {
                      commit(text);
                    }
                  }}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" &&
                      !event.nativeEvent.isComposing &&
                      items.length === 0 &&
                      text.trim()
                    ) {
                      event.preventDefault();
                      commit(text);
                    }
                  }}
                  placeholder={chosen.length === 0 ? "Add people…" : ""}
                />
              </>
            )}
          </ComboboxValue>
        </ComboboxChips>
        <ComboboxContent anchor={anchor}>
          <ComboboxList>
            {(person: Recipient) => (
              <ComboboxItem
                className="h-auto py-1.5"
                key={person.address}
                value={person}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Initials recipient={person} size="sm" />
                  <span className="flex min-w-0 flex-col">
                    <span>{person.name}</span>
                    <span className="text-muted-foreground text-xs">
                      {person.address}
                    </span>
                  </span>
                </span>
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <FieldDescription>
        Type or paste addresses separated by commas. One that isn&apos;t an
        address is marked.
      </FieldDescription>
    </Field>
  );
}
