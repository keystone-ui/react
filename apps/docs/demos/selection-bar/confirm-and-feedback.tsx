"use client";

import {
  SelectionBar,
  SelectionBarButton,
  SelectionBarClose,
  SelectionBarGroup,
  SelectionBarLabel,
  SelectionBarSeparator,
} from "@keystoneui/react/selection-bar";
import {
  Copy as CopyIcon,
  FilePlus as FilePlusIcon,
  Trash as TrashIcon,
} from "lucide-react";
import { useState } from "react";

const CUSTOMER_IDS = ["cus_8f2k41", "cus_3m9q07"];

export default function SelectionBarConfirmAndFeedback() {
  const [count, setCount] = useState(2);
  const open = count > 0;
  const clear = () => setCount(0);
  const noun = count === 1 ? "customer" : "customers";

  return (
    // The controls sit at the top and the bar at the bottom, so the controls
    // stay put when the bar closes and takes its height with it.
    <div className="flex min-h-[220px] w-full flex-col items-center justify-between gap-4 py-4">
      <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
        <button
          className="cursor-pointer rounded-md border border-border bg-background px-2 py-1 text-xs hover:bg-accent"
          onClick={() => setCount(1)}
          type="button"
        >
          Select 1
        </button>
        <button
          className="cursor-pointer rounded-md border border-border bg-background px-2 py-1 text-xs hover:bg-accent"
          onClick={() => setCount(2)}
          type="button"
        >
          Select 2
        </button>
      </div>
      <SelectionBar onClear={clear} open={open} position="inline">
        <SelectionBarClose />
        <SelectionBarGroup>
          <SelectionBarLabel>
            {count} {noun} selected
          </SelectionBarLabel>
        </SelectionBarGroup>
        <SelectionBarButton
          disabled={count !== 1}
          disabledReason="Select one customer to draft a contract"
        >
          <FilePlusIcon />
          New contract
        </SelectionBarButton>
        {/* The promise decides the label: "Copied" once the clipboard has
            the IDs, "Copy failed" if the browser refuses the write. */}
        <SelectionBarButton
          doneLabel="Copied"
          failedLabel="Copy failed"
          onClick={async () => {
            await navigator.clipboard.writeText(
              CUSTOMER_IDS.slice(0, count).join("\n")
            );
          }}
        >
          <CopyIcon />
          Copy IDs
        </SelectionBarButton>
        <SelectionBarSeparator />
        <SelectionBarButton
          aria-label="Delete"
          confirmLabel={`Delete ${count}?`}
          onClick={clear}
          shape="icon"
          tone="destructive"
        >
          <TrashIcon />
        </SelectionBarButton>
      </SelectionBar>
    </div>
  );
}
