"use client";

// Adapted from shadcn/ui's AI Elements Checkpoint (MIT). Keystone changes:
// restoring asks first in an AlertDialog, focus lands on an Undo button
// once the later messages are gone, and Undo puts them back.

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@keystoneui/react/alert-dialog";
import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import { Button } from "@keystoneui/react/button";
import { Marker, MarkerContent, MarkerIcon } from "@keystoneui/react/marker";
import { Message, MessageContent } from "@keystoneui/react/message";
import { History } from "lucide-react";
import { Fragment, useEffect, useId, useRef, useState } from "react";

// The copy is English, so counts are too: "1,284 messages" everywhere.
const countFormat = new Intl.NumberFormat("en");

interface Turn {
  /** Marks the end of this turn as a point you can restore, with a label. */
  checkpoint?: string;
  from: "user" | "agent";
  id: string;
  text: string;
}

/**
 * A point in the thread you can return to: a separator Marker with the
 * checkpoint's label and a "Restore checkpoint" button, which asks first.
 * `removes` is how many messages come after it; at 0 there is nothing to
 * restore and the button is gone. Once `restored`, the row says so and
 * offers Undo, which takes the keyboard focus.
 */
export function Checkpoint({
  label,
  onRestore,
  onUndo,
  removes,
  restored = false,
}: {
  label: string;
  onRestore: () => void;
  onUndo: () => void;
  removes: number;
  restored?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const labelId = useId();
  const undoRef = useRef<HTMLButtonElement>(null);
  const restoreRef = useRef<HTMLButtonElement>(null);
  // After Undo the Undo button is gone; send focus back to Restore.
  const focusRestore = useRef(false);
  useEffect(() => {
    if (!restored && focusRestore.current) {
      focusRestore.current = false;
      restoreRef.current?.focus();
    }
  }, [restored]);

  return (
    <AlertDialog onOpenChange={setOpen} open={open}>
      <Marker variant="separator">
        <MarkerIcon>
          <History />
        </MarkerIcon>
        <MarkerContent className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
          {/* A label can be one long word (an identifier, a branch), so it
              wraps anywhere rather than push past the row. */}
          <span className="wrap-anywhere min-w-0" id={labelId}>
            {restored ? `Restored to ${label}` : `Checkpoint: ${label}`}
          </span>
          {restored ? (
            <Button
              aria-describedby={labelId}
              onClick={() => {
                focusRestore.current = true;
                onUndo();
              }}
              ref={undoRef}
              size="xs"
              variant="ghost"
            >
              Undo
            </Button>
          ) : null}
          {!restored && removes > 0 ? (
            <AlertDialogTrigger
              aria-describedby={labelId}
              ref={restoreRef}
              render={
                // Two lines rather than past the row, at 200% text on a phone.
                <Button
                  className="h-auto min-h-(--ks-control-xs,1.5rem) max-w-full whitespace-normal"
                  size="xs"
                  variant="outline"
                />
              }
            >
              Restore checkpoint
            </AlertDialogTrigger>
          ) : null}
        </MarkerContent>
      </Marker>
      <AlertDialogContent finalFocus={() => undoRef.current ?? true}>
        <AlertDialogHeader>
          <AlertDialogTitle>Restore this checkpoint?</AlertDialogTitle>
          <AlertDialogDescription>
            The conversation goes back to “{label}”.{" "}
            {removes === 1
              ? "The message after it is removed."
              : `The ${countFormat.format(removes)} messages after it are removed.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              setOpen(false);
              onRestore();
            }}
          >
            Restore
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/**
 * A conversation with checkpoints. Restoring one keeps its turn and drops
 * every message after it; Undo brings them back.
 */
function CheckpointThread({ turns: initialTurns }: { turns: Turn[] }) {
  const [turns, setTurns] = useState(initialTurns);
  const [restored, setRestored] = useState<{
    id: string;
    removed: Turn[];
  } | null>(null);

  return (
    <div className="flex flex-col gap-4">
      {turns.map((turn, index) => (
        <Fragment key={turn.id}>
          {turn.from === "user" ? (
            <Message align="end">
              <MessageContent>
                <Bubble align="end" variant="muted">
                  <BubbleContent>{turn.text}</BubbleContent>
                </Bubble>
              </MessageContent>
            </Message>
          ) : (
            <Message>
              <MessageContent>
                <p className="leading-relaxed">{turn.text}</p>
              </MessageContent>
            </Message>
          )}
          {turn.checkpoint ? (
            <Checkpoint
              label={turn.checkpoint}
              onRestore={() => {
                setRestored({ id: turn.id, removed: turns.slice(index + 1) });
                setTurns(turns.slice(0, index + 1));
              }}
              onUndo={() => {
                if (restored) {
                  setTurns([...turns, ...restored.removed]);
                  setRestored(null);
                }
              }}
              removes={turns.length - index - 1}
              restored={restored?.id === turn.id}
            />
          ) : null}
        </Fragment>
      ))}
    </div>
  );
}

export default function Checkpoint01() {
  const turns: Turn[] = [
    {
      from: "user",
      id: "t1",
      text: "Rename the Button component to Action.",
    },
    {
      checkpoint: "Button renamed",
      from: "agent",
      id: "t2",
      text: "Renamed Button to Action in components/ui/action.tsx and updated the 14 files that import it.",
    },
    { from: "user", id: "t3", text: "Update the docs to match." },
    {
      checkpoint: "Docs updated",
      from: "agent",
      id: "t4",
      text: "Moved the Button page to docs/components/action.mdx and replaced every mention of Button with Action.",
    },
  ];
  return (
    <div className="mx-auto w-full max-w-md p-4 text-sm">
      <CheckpointThread turns={turns} />
    </div>
  );
}
