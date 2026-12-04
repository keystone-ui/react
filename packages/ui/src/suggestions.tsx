"use client";

import { Children, createContext, type ReactNode, useContext } from "react";
import { Button, type ButtonProps } from "./button";
import { Reel } from "./reel";
import { cn, mergeClassName } from "./utils";

/*
 * Prompts a person can send without typing, as a row of outline buttons above
 * the prompt input. The row stays on one line and scrolls sideways in a Reel,
 * with arrows on a pointer device and a fade at the end that has more.
 *
 * Adapted from shadcn/ui's AI Elements Suggestion (MIT).
 */

interface SuggestionsContextValue {
  onSelect?: ((suggestion: string) => void) | undefined;
}

const SuggestionsContext = createContext<SuggestionsContextValue>({});

interface SuggestionsProps {
  /** Names the row for assistive technology. @default "Suggestions" */
  "aria-label"?: string;
  /** The `Suggestion` buttons. */
  children: ReactNode;
  /** Classes for the root (the Reel). */
  className?: string;
  /** Called with a suggestion's text when it is pressed. */
  onSelect?: (suggestion: string) => void;
}

/**
 * The row: a labelled group in a Reel. It fills its container, which is
 * what a long suggestion is measured against.
 */
function Suggestions({
  "aria-label": ariaLabel = "Suggestions",
  children,
  className,
  onSelect,
}: SuggestionsProps) {
  return (
    <SuggestionsContext.Provider value={{ onSelect }}>
      <Reel className={cn("@container/suggestions w-full", className)}>
        {/* biome-ignore lint/a11y/useSemanticElements: a group of buttons, not a fieldset */}
        <div
          aria-label={ariaLabel}
          className="flex w-max gap-2"
          data-slot="suggestions"
          role="group"
        >
          {children}
        </div>
      </Reel>
    </SuggestionsContext.Provider>
  );
}

interface SuggestionProps extends Omit<ButtonProps, "onSelect"> {
  /** Called with `suggestion` when pressed, before the row's `onSelect`. */
  onSelect?: (suggestion: string) => void;
  /** The prompt this button sends. Also its label, unless you pass children. */
  suggestion: string;
}

/**
 * Puts each run of bare text (adjacent strings and numbers) in a span that can
 * cut itself with an ellipsis, with the run as its `title`. A button cannot
 * ellipsize its own text, which sits in an anonymous flex item. Elements, and
 * runs of only whitespace, pass through untouched.
 */
function ellipsizeText(children: ReactNode): ReactNode {
  const out: ReactNode[] = [];
  let text = "";
  const flush = () => {
    const title = text.replace(/\s+/g, " ").trim();
    if (title) {
      out.push(
        <span
          className="min-w-0 truncate"
          key={`text-${out.length}`}
          title={title}
        >
          {text}
        </span>
      );
    } else if (text) {
      out.push(text);
    }
    text = "";
  };
  for (const child of Children.toArray(children)) {
    if (typeof child === "string" || typeof child === "number") {
      text += child;
    } else {
      flush();
      out.push(child);
    }
  }
  flush();
  return out;
}

/**
 * One suggested prompt: an outline button on the 32px rung. A prompt wider
 * than four fifths of the row is cut with an ellipsis, so the next one
 * still peeks in; its full text stays the button's name and its `title`.
 */
function Suggestion({
  children,
  className,
  onClick,
  onSelect,
  size = "sm",
  suggestion,
  variant = "outline",
  ...props
}: SuggestionProps) {
  const row = useContext(SuggestionsContext);
  return (
    <Button
      className={mergeClassName(
        "max-w-[80cqi] shrink-0 rounded-full",
        className
      )}
      data-slot="suggestion"
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) {
          return;
        }
        onSelect?.(suggestion);
        row.onSelect?.(suggestion);
      }}
      size={size}
      variant={variant}
      {...props}
    >
      {ellipsizeText(children ?? suggestion)}
    </Button>
  );
}

export type { SuggestionProps, SuggestionsProps };
export { Suggestion, Suggestions };
