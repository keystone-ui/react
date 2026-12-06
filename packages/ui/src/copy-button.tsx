"use client";

import { Check as CheckIcon, Copy as CopyIcon } from "lucide-react";
import type * as React from "react";
import { useEffect, useRef, useState } from "react";

import { Button } from "./button";
import { cn, mergeClassName } from "./utils";

const RESET_DELAY_MS = 2000;

export interface CopyButtonProps
  extends Omit<React.ComponentProps<typeof Button>, "children" | "value"> {
  /** Called after the value reaches the clipboard. */
  onCopied?: (value: string) => void;
  /** How long the confirmed state lasts, in milliseconds. @default 2000 */
  resetDelay?: number;
  /** The text placed on the clipboard. */
  value: string;
}

const ICON_SWAP =
  "transition-[opacity,scale,filter] duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))";

/**
 * Copies a value to the clipboard and confirms it.
 *
 * The affordance itself is trivial; the reason it is a component is that the
 * hand-rolled version is not. Every copy of it in this repo shared the same
 * three defects — the reset timer was never cleared, so a click followed by an
 * unmount set state on a dead component; `writeText` was not awaited, so a
 * rejection surfaced as an unhandled promise; and the failure path showed a
 * tick anyway, telling the user something was copied when nothing was.
 * Clipboard access throws whenever the document is not focused or the context
 * is insecure, which is not an edge case on a docs site.
 *
 * Pairs with a value rather than wrapping it, so it composes beside monospace
 * IDs, inside an `InputGroup`, or in a table cell without assuming a layout.
 */
type ClickEvent = Parameters<NonNullable<CopyButtonProps["onClick"]>>[0];

function CopyButton({
  "aria-label": ariaLabel,
  className,
  onClick,
  onCopied,
  resetDelay = RESET_DELAY_MS,
  size = "icon-sm",
  value,
  variant = "ghost",
  ...props
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timeout.current) {
        clearTimeout(timeout.current);
      }
    },
    []
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Leave the icon alone. A tick after a failed write is worse than no
      // feedback — it tells the user the value is on their clipboard when it
      // is not, and they find out when they paste.
      return;
    }

    onCopied?.(value);
    setCopied(true);

    if (timeout.current) {
      clearTimeout(timeout.current);
    }
    timeout.current = setTimeout(() => setCopied(false), resetDelay);
  };

  // An app's own handler runs first, and the merged one of a Base UI trigger
  // (`<TooltipTrigger render={<CopyButton />} />`) arrives here too; neither
  // replaces the copy. Calling `preventDefault()` skips it.
  const handleClick = (event: ClickEvent) => {
    onClick?.(event);
    if (event.defaultPrevented) {
      return;
    }
    handleCopy();
  };

  const button = (
    <Button
      aria-label={ariaLabel ?? (copied ? "Copied" : "Copy")}
      className={mergeClassName("text-muted-foreground", className)}
      data-copied={copied || undefined}
      data-slot="copy-button"
      onClick={handleClick}
      size={size}
      type="button"
      variant={variant}
      {...props}
    >
      {/* Both icons stay mounted and crossfade, so the swap reads as one
          state change rather than a flicker. */}
      <span className="grid *:col-start-1 *:row-start-1">
        <CopyIcon
          className={cn(
            ICON_SWAP,
            copied ? "scale-50 opacity-0 blur-[2px]" : "scale-100 opacity-100"
          )}
        />
        <CheckIcon
          className={cn(
            ICON_SWAP,
            copied ? "scale-100 opacity-100" : "scale-50 opacity-0 blur-[2px]"
          )}
        />
      </span>
    </Button>
  );

  if (ariaLabel === undefined) {
    return button;
  }
  // The app's name ("Copy API key") stays on the button, so the confirmation
  // is announced from a polite region beside it, mounted from the first
  // render because a region that mounts with its text is often not read. It
  // sits outside the button, whose children assistive technology may flatten
  // into the name, and carries no data-slot, so a ButtonGroup's rounding
  // still finds the button as its last part. A live region, not a `status`:
  // a thread of messages holds a copy button per message, and the page's own
  // status (a typing indicator) should stay the only one.
  return (
    <>
      {button}
      <span aria-atomic="true" aria-live="polite" className="sr-only">
        {copied ? "Copied" : ""}
      </span>
    </>
  );
}

CopyButton.displayName = "CopyButton";

export { CopyButton };
