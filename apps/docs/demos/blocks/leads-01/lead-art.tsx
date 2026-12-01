import { cn } from "@keystoneui/react/utils";

/**
 * Empty-state illustrations for the lead record's tabs: a small, quiet
 * mock-up of what the tab will hold once it has content. Drawn from three
 * shapes so they read as one family, all on theme tokens:
 *
 * - a card: the popover surface with a hairline border
 * - skeleton lines: muted bars, the second line of a pair fainter
 * - one chart-token dot or mark per row, the only colour
 *
 * One element per scene is lifted and tilted, to hint at the first action.
 * Decorative only: callers render them inside an `aria-hidden` wrapper.
 */

const CARD = "rounded-xl border bg-popover";

function Line({ w, faint }: { w: string; faint?: boolean }) {
  return (
    <span
      className={cn(
        "block h-1.5 shrink-0 rounded-full",
        faint ? "bg-muted" : "bg-muted-foreground/25"
      )}
      style={{ width: w }}
    />
  );
}

const MARK = [
  "bg-(--chart-1)",
  "bg-(--chart-2)",
  "bg-(--chart-3)",
  "bg-(--chart-4)",
  "bg-(--chart-5)",
];

function Avatar({ tone }: { tone: number }) {
  return (
    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted">
      <span className={cn("size-2.5 rounded-full", MARK[tone % MARK.length])} />
    </span>
  );
}

function MessageRow({ tone, w }: { tone: number; w: string }) {
  return (
    <div className="flex h-11 items-center gap-3 px-3.5">
      <Avatar tone={tone} />
      <span className="flex flex-1 flex-col gap-1.5">
        <Line w={w} />
        <Line faint w="45%" />
      </span>
      <Line faint w="18px" />
    </div>
  );
}

/** A thread list, with a new message landing on top. */
export function EmailsArt() {
  return (
    <div className="relative h-40 w-72">
      <div
        className={cn(
          CARD,
          "absolute inset-x-0 top-6 divide-y overflow-hidden shadow-md"
        )}
      >
        <MessageRow tone={0} w="58%" />
        <MessageRow tone={2} w="46%" />
        <MessageRow tone={4} w="62%" />
      </div>
      <div
        className={cn(CARD, "absolute top-0 left-10 w-56 -rotate-3 shadow-lg")}
      >
        <div className="flex h-11 items-center gap-3 px-3.5">
          <Avatar tone={1} />
          <span className="flex flex-1 flex-col gap-1.5">
            <Line w="70%" />
            <Line faint w="40%" />
          </span>
          <span className="size-1.5 shrink-0 rounded-full bg-(--info)" />
        </div>
      </div>
    </div>
  );
}

function TaskRow({ done, w }: { done?: boolean; w: string }) {
  return (
    <div className="flex h-10 items-center gap-3 px-3.5">
      <span
        className={cn(
          "flex size-3.5 shrink-0 items-center justify-center rounded-[4px] border",
          done && "border-primary bg-primary"
        )}
      >
        {done ? (
          <svg
            aria-hidden="true"
            className="size-2.5 text-primary-foreground"
            fill="none"
            viewBox="0 0 10 10"
          >
            <path
              d="M2 5.2 4.2 7.4 8 3"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.6"
            />
          </svg>
        ) : null}
      </span>
      <span className={cn("flex-1", done && "opacity-50")}>
        <Line w={w} />
      </span>
      <span className="h-3.5 w-8 shrink-0 rounded-full border bg-muted" />
    </div>
  );
}

/** A checklist, with the next task being added at the bottom. */
export function TasksArt() {
  return (
    <div className="relative h-40 w-72">
      <div
        className={cn(
          CARD,
          "absolute inset-x-0 top-0 divide-y overflow-hidden shadow-md"
        )}
      >
        <TaskRow done w="52%" />
        <TaskRow w="64%" />
        <TaskRow w="44%" />
      </div>
      <div
        className={cn(CARD, "absolute top-28 left-12 w-52 -rotate-2 shadow-lg")}
      >
        <div className="flex h-10 items-center gap-3 px-3.5">
          <span className="size-3.5 shrink-0 rounded-[4px] border border-dashed" />
          <Line w="58%" />
          <span className="h-3 w-px bg-foreground/60" />
        </div>
      </div>
    </div>
  );
}

/** A week of the calendar, with a meeting being dropped onto a day. */
export function MeetingsArt() {
  return (
    <div className="relative h-40 w-72">
      <div className={cn(CARD, "absolute inset-x-0 top-0 p-3.5 shadow-md")}>
        <div className="mb-3 flex items-center justify-between">
          <Line w="34%" />
          <Line faint w="20%" />
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {Array.from({ length: 10 }, (_, cell) => (
            <span
              className={cn(
                "h-7 rounded-md bg-muted",
                cell === 3 && "bg-(--chart-2)/30"
              )}
              // biome-ignore lint/suspicious/noArrayIndexKey: static grid cells
              key={cell}
            />
          ))}
        </div>
      </div>
      <div
        className={cn(
          CARD,
          "absolute top-24 left-20 flex w-44 rotate-3 items-center gap-2.5 px-3 py-2.5 shadow-lg"
        )}
      >
        <span className="h-7 w-1 shrink-0 rounded-full bg-(--chart-1)" />
        <span className="flex flex-col gap-1.5">
          <Line w="96px" />
          <Line faint w="60px" />
        </span>
      </div>
    </div>
  );
}

function NoteCard({
  className,
  lines,
  tone,
}: {
  className: string;
  lines: string[];
  tone: number;
}) {
  return (
    <div
      className={cn(CARD, "absolute flex w-44 flex-col gap-2 p-3.5", className)}
    >
      <span className="flex items-center gap-2">
        <span className={cn("size-4 rounded-full", MARK[tone % MARK.length])} />
        <Line w="40%" />
      </span>
      {lines.map((w, index) => (
        <Line faint={index > 0} key={w} w={w} />
      ))}
    </div>
  );
}

/** Two notes on the pile, and a new one being written. */
export function NotesArt() {
  return (
    <div className="relative h-40 w-72">
      <NoteCard
        className="top-0 left-4 opacity-60"
        lines={["84%", "62%"]}
        tone={3}
      />
      <NoteCard
        className="top-6 left-16 shadow-md"
        lines={["90%", "76%", "48%"]}
        tone={0}
      />
      <div
        className={cn(
          CARD,
          "absolute top-28 left-28 flex w-36 -rotate-3 items-center gap-2 px-3 py-2.5 shadow-lg"
        )}
      >
        <Line w="62%" />
        <span className="h-3 w-px bg-foreground/60" />
      </div>
    </div>
  );
}

/** A short timeline: a few events down a line. */
export function ActivityArt() {
  return (
    <div className={cn(CARD, "relative w-72 p-4 shadow-md")}>
      <span className="absolute top-7 bottom-7 left-[25px] w-px bg-border" />
      <div className="flex flex-col gap-4">
        {[
          ["bg-(--chart-2)", "58%"],
          ["bg-(--info)", "46%"],
          ["bg-muted-foreground", "52%"],
        ].map(([dot, w]) => (
          <div className="relative flex items-center gap-3" key={w}>
            <span className="flex size-4 shrink-0 items-center justify-center rounded-full border bg-popover">
              <span className={cn("size-1.5 rounded-full", dot)} />
            </span>
            <span className="flex flex-1 flex-col gap-1.5">
              <Line w={w} />
              <Line faint w="32%" />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
