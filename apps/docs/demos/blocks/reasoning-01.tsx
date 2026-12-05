"use client";

// Adapted from shadcn/ui's Reasoning (MIT), an AI Elements recipe built on
// Trace. Keystone changes: no AI SDK and no network. A local timer plays the
// reply and shows the final state at once under reduced motion, and one polite
// status announces the transitions (thinking, then thought) instead of every
// word that streams in.

import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import { Button } from "@keystoneui/react/button";
import { useReducedMotion } from "@keystoneui/react/hooks";
import { Message, MessageContent } from "@keystoneui/react/message";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@keystoneui/react/trace";
import { Brain, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";

const QUESTION = "Why is the checkout deploy so slow?";

const THINKING = `The deploy log has three phases. Install takes 38s and next build takes 52s, both normal for this repo.

Image optimization takes 3m 50s. It reruns on every deploy because its cache key includes the commit hash, so the cache never hits.`;

const ANSWER =
  "Image optimization is the bottleneck. Key its cache on the lockfile and the image directory instead of the commit hash, and the deploy should take under two minutes.";

/**
 * How long the model thought. The model does not report it: time it on your
 * server and send it with the message.
 */
const THOUGHT_SECONDS = 12;

/**
 * A duration as it shows and as it is read aloud: 12 is "12s" and "12
 * seconds", 754.3 is "12m 34s" and "12 minutes 34 seconds", 3720 is "1h 2m"
 * and "1 hour 2 minutes". A measured float rounds to whole seconds.
 */
function formatDuration(seconds: number) {
  const total = Math.max(0, Math.round(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const units: [number, string, string][] = [
    [hours, "h", "hour"],
    [minutes, "m", "minute"],
    [total % 60, "s", "second"],
  ];
  // The largest unit that is not zero, and the next one when it is not
  // zero either: "1h 2m", "12m 34s", "12s".
  const first = units.findIndex(([value]) => value > 0);
  const shown = units
    .slice(first === -1 ? 2 : first, first === -1 ? 3 : first + 2)
    .filter(([value], index) => index === 0 || value > 0);
  return {
    long: shown
      .map(([value, , word]) => `${value} ${word}${value === 1 ? "" : "s"}`)
      .join(" "),
    short: shown.map(([value, unit]) => `${value}${unit}`).join(" "),
  };
}

/** The thinking as it streams in, a word at a time. */
const WORDS = THINKING.match(/\S+\s*/g) ?? [];

/** One word every 50 ms, so the thought streams in for about two seconds. */
const WORD_INTERVAL = 50;

/**
 * Plays a fixed run one step at a time, from 0 up to `length`, on a local
 * timer, when `play` is set. Otherwise, and under reduced motion, it returns
 * `length`: the run loads finished, so the server and the first browser
 * render agree and nothing grows on load. Replace it with your agent's stream.
 */
function usePlayback(length: number, interval: number, play: boolean): number {
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState(play ? 0 : length);

  useEffect(() => {
    if (reduceMotion || step >= length) {
      return;
    }
    const timer = setTimeout(() => setStep(step + 1), interval);
    return () => clearTimeout(timer);
  }, [interval, length, reduceMotion, step]);

  return reduceMotion ? length : step;
}

export interface ReasoningProps {
  /** Whether the model is still thinking. */
  running: boolean;
  /** How long the model thought, shown once it is done. */
  seconds?: number;
  /** The thinking so far. */
  text: string;
}

/**
 * One reasoning part as a Trace row. It reads "Thinking" and shimmers while
 * the model thinks, then "Thought for 12s". It opens while the model thinks
 * and closes when it is done, unless the reader opened or closed it: their
 * choice wins. Until the first words arrive there is nothing to open, so it is
 * a plain line.
 */
export function Reasoning({ running, seconds, text }: ReasoningProps) {
  const [open, setOpen] = useState<boolean | undefined>(undefined);
  const duration =
    running || seconds === undefined ? undefined : formatDuration(seconds);
  let shown = running ? "Thinking" : "Thought";
  if (duration) {
    shown += ` for ${duration.short}`;
  }

  const line = (
    <TraceLine status={running ? "running" : undefined}>
      <TraceIcon>
        <Brain />
      </TraceIcon>
      {/* The time sits in elements, so the title is passed whole. */}
      <TraceTitle title={shown}>
        {running ? "Thinking" : "Thought"}
        {duration ? (
          <>
            {" for "}
            <span aria-hidden="true">{duration.short}</span>
            <span className="sr-only">{duration.long}</span>
          </>
        ) : null}
      </TraceTitle>
    </TraceLine>
  );

  if (text.length === 0) {
    return line;
  }

  return (
    <TraceCollapsible onOpenChange={setOpen} open={open ?? running}>
      <TraceCollapsibleTrigger>{line}</TraceCollapsibleTrigger>
      <TraceCollapsibleContent className="whitespace-pre-wrap">
        {text}
      </TraceCollapsibleContent>
    </TraceCollapsible>
  );
}

/**
 * A question and the agent's reply: its thinking, then the answer. It loads
 * finished; with `animate`, the thinking streams in on a local timer, then the
 * answer appears. Drive `Reasoning` from your agent's stream instead.
 */
function ReasoningTurn({ animate = false }: { animate?: boolean }) {
  const step = usePlayback(WORDS.length, WORD_INTERVAL, animate);
  const running = step < WORDS.length;

  return (
    <div className="flex w-full flex-col gap-4">
      <Message align="end">
        <MessageContent>
          <Bubble>
            <BubbleContent>{QUESTION}</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Message>
        <MessageContent className="gap-4">
          <Trace>
            <Reasoning
              running={running}
              seconds={THOUGHT_SECONDS}
              text={WORDS.slice(0, step).join("")}
            />
          </Trace>
          {running ? null : <p>{ANSWER}</p>}
        </MessageContent>
      </Message>
      {/* One polite status that changes only when the state does. The words
          stream outside it, so a screen reader is not read each one. */}
      <p className="sr-only" role="status">
        {running
          ? "Thinking"
          : `Thought for ${formatDuration(THOUGHT_SECONDS).long}`}
      </p>
    </div>
  );
}

export default function Reasoning01() {
  // The turn loads finished; Replay remounts it playing, which resets its
  // timer and open state. Replay sits above the turn, so the reply growing
  // below never moves it. Under reduced motion the final state shows at once,
  // so there is nothing to replay: CSS hides it before the first paint, where
  // removing it after hydration would pull the turn up.
  const [run, setRun] = useState(0);

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6 px-4 py-8">
      <Button
        className="self-start motion-reduce:hidden"
        onClick={() => setRun((count) => count + 1)}
        size="sm"
        variant="outline"
      >
        <RotateCcw />
        Replay
      </Button>
      <ReasoningTurn animate={run > 0} key={run} />
    </div>
  );
}
