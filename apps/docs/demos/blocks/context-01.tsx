"use client";

// Adapted from shadcn/ui's AI Elements Context (MIT). Keystone changes: the
// trigger is a ring and a percentage sized for a prompt toolbar, its
// accessible name carries the token counts, and the warning and critical
// levels add a word and the status text tokens rather than colour alone.

import {
  HoverCard,
  HoverCardContent,
  type HoverCardProps,
  HoverCardTrigger,
} from "@keystoneui/react/hover-card";
import { InputGroupButton } from "@keystoneui/react/input-group";
import { Progress } from "@keystoneui/react/progress";
import {
  PromptInput,
  PromptInputAttachButton,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptInputTools,
} from "@keystoneui/react/prompt-input";
import { ToggleGroup, ToggleGroupItem } from "@keystoneui/react/toggle-group";
import { cn } from "@keystoneui/react/utils";
import { type MouseEvent, type PointerEvent, useRef, useState } from "react";

/** Token counts for the conversation so far. */
interface ContextUsageData {
  /**
   * Input tokens read back from the prompt cache. Some providers leave it
   * out; a missing count adds nothing.
   */
  cached?: number;
  input: number;
  /** The model's context window. Your provider's docs list it. */
  limit: number;
  output: number;
}

type ContextLevel = "ok" | "warning" | "critical";

const tokenFormat = new Intl.NumberFormat("en", {
  maximumFractionDigits: 1,
  notation: "compact",
});

/** 53800 -> "53.8K", 128000 -> "128K". */
function formatTokens(value: number) {
  return tokenFormat.format(value);
}

/** A count as a number of tokens: a missing or negative one is 0. */
function tokens(value: number | undefined) {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : 0;
}

const LEVEL_TEXT: Record<ContextLevel, string> = {
  ok: "text-muted-foreground",
  warning: "text-(--warning-text,var(--warning))",
  critical: "text-destructive",
};

const LEVEL_PROGRESS = {
  ok: "default",
  warning: "warning",
  critical: "destructive",
} as const;

const RING_RADIUS = 6;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

/**
 * A 16px ring filled to `ratio` (0 to 1), in the current text color. In a
 * toolbar too narrow for the trigger (200% text on a phone), the ring
 * shrinks before the percentage is cut.
 */
function UsageRing({ ratio }: { ratio: number }) {
  return (
    <svg
      aria-hidden="true"
      className="size-4 min-w-0 shrink -rotate-90"
      fill="none"
      viewBox="0 0 16 16"
    >
      <circle
        className="stroke-current opacity-25"
        cx="8"
        cy="8"
        r={RING_RADIUS}
        strokeWidth="2"
      />
      <circle
        className="stroke-current"
        cx="8"
        cy="8"
        r={RING_RADIUS}
        strokeDasharray={RING_LENGTH}
        strokeDashoffset={RING_LENGTH * (1 - ratio)}
        strokeLinecap="round"
        strokeWidth="2"
      />
    </svg>
  );
}

/**
 * A hover card opens on hover and on keyboard focus, and a touch screen has
 * neither, so a tap on its trigger did nothing. This makes a touch or pen
 * tap toggle the card; a tap outside closes it, as any outside press does.
 * Mouse and keyboard keep the card's own behavior.
 *
 * Chromium on Linux follows a tap with a mouseleave, which the card reads
 * as the pointer leaving its trigger, so a card a tap opened ignores a
 * hover close.
 */
function useTapToOpen() {
  const [open, setOpen] = useState(false);
  const pointer = useRef<string | null>(null);
  const tapped = useRef(false);
  const onOpenChange: HoverCardProps["onOpenChange"] = (next, details) => {
    if (!next && tapped.current && details.reason === "trigger-hover") {
      return;
    }
    tapped.current = false;
    setOpen(next);
  };
  return {
    root: { onOpenChange, open },
    trigger: {
      onClick: (event: MouseEvent) => {
        const type = pointer.current;
        pointer.current = null;
        if (type === "touch" || type === "pen") {
          event.preventDefault();
          tapped.current = !open;
          setOpen(!open);
        }
      },
      onPointerDown: (event: PointerEvent) => {
        pointer.current = event.pointerType;
      },
    },
  };
}

/**
 * How much of the model's context window the conversation has used: a ring
 * and a percentage for a prompt toolbar, opening a card with a progress
 * bar, used and total tokens, and the input, output and cached breakdown.
 * On a touch screen a tap opens the card.
 * From `warningAt` the ring and the card turn to the warning color and say
 * "Filling up"; from `criticalAt` they turn destructive and say "Almost
 * full".
 */
function ContextUsage({
  criticalAt = 0.9,
  usage,
  warningAt = 0.7,
}: {
  /** The share (0 to 1) from which the context is almost full. @default 0.9 */
  criticalAt?: number;
  usage: ContextUsageData;
  /** The share (0 to 1) from which the context is filling up. @default 0.7 */
  warningAt?: number;
}) {
  const input = tokens(usage.input);
  const output = tokens(usage.output);
  const cached = tokens(usage.cached);
  const limit = tokens(usage.limit);
  const used = input + cached + output;
  const ratio = limit > 0 ? Math.min(used / limit, 1) : 0;
  const percent = Math.round(ratio * 100);
  let level: ContextLevel = "ok";
  if (ratio >= criticalAt) {
    level = "critical";
  } else if (ratio >= warningAt) {
    level = "warning";
  }
  const status = {
    ok: null,
    warning: "Filling up",
    critical: "Almost full",
  }[level];
  const total = `${formatTokens(used)} of ${formatTokens(limit)} tokens`;
  const rows = [
    { label: "Input", value: input },
    { label: "Output", value: output },
    { label: "Cached", value: cached },
  ];
  const tap = useTapToOpen();

  return (
    <HoverCard {...tap.root}>
      <HoverCardTrigger
        closeDelay={150}
        delay={300}
        {...tap.trigger}
        render={
          <InputGroupButton
            className={cn(
              "min-w-0 shrink gap-1.5 tabular-nums",
              LEVEL_TEXT[level]
            )}
            size="sm"
          />
        }
      >
        <UsageRing ratio={ratio} />
        {percent}%
        <span className="sr-only">
          {" "}
          of context used, {total}
          {status ? `. ${status}` : ""}
        </span>
      </HoverCardTrigger>
      <HoverCardContent align="start" className="flex w-72 flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <span className="font-medium">Context window</span>
          <span className="text-muted-foreground text-xs tabular-nums">
            {formatTokens(used)} / {formatTokens(limit)} tokens
          </span>
        </div>
        <Progress
          aria-label="Context used"
          color={LEVEL_PROGRESS[level]}
          value={percent}
        />
        <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1">
          {rows.map((row) => (
            <div className="contents" key={row.label}>
              <dt className="text-muted-foreground">{row.label}</dt>
              <dd className="text-end tabular-nums">
                {formatTokens(row.value)}
              </dd>
            </div>
          ))}
        </dl>
        {status ? (
          <p className={cn("text-xs leading-relaxed", LEVEL_TEXT[level])}>
            <span className="font-medium">{status}:</span> {percent}% of the
            window is used. Start a new conversation before a long task, so the
            agent keeps every earlier message in view.
          </p>
        ) : null}
      </HoverCardContent>
    </HoverCard>
  );
}

export default function Context01({
  samples,
}: {
  samples?: Record<ContextLevel, ContextUsageData>;
}) {
  // Three fixed conversations, one per level, so the preview shows each.
  // `samples` replaces them, for the stories' worst-case tests.
  const levels = samples ?? {
    ok: { cached: 31_200, input: 18_400, limit: 128_000, output: 4200 },
    warning: { cached: 62_000, input: 31_500, limit: 128_000, output: 9800 },
    critical: { cached: 81_000, input: 30_200, limit: 128_000, output: 9400 },
  };
  const [level, setLevel] = useState<ContextLevel>("ok");
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 p-4">
      {/* Spaced items wrap at 200% text instead of running off a phone. */}
      <ToggleGroup
        aria-label="Sample conversation"
        className="self-center"
        onValueChange={(next) => {
          if (next[0]) {
            setLevel(next[0] as ContextLevel);
          }
        }}
        size="sm"
        spacing={1}
        value={[level]}
        variant="outline"
      >
        <ToggleGroupItem value="ok">Early</ToggleGroupItem>
        <ToggleGroupItem value="warning">Long</ToggleGroupItem>
        <ToggleGroupItem value="critical">Near the limit</ToggleGroupItem>
      </ToggleGroup>
      <PromptInput onSubmit={() => undefined}>
        <PromptInputTextarea placeholder="Ask the agent to change your code" />
        <PromptInputToolbar>
          <PromptInputTools>
            <PromptInputAttachButton />
            <ContextUsage usage={levels[level]} />
          </PromptInputTools>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
    </div>
  );
}
