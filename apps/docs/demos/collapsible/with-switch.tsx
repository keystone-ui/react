"use client";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@keystoneui/react/collapsible";
import { Switch } from "@keystoneui/react/switch";
import {
  ChevronDown as ChevronDownIcon,
  Sparkles as SparklesIcon,
} from "lucide-react";
import { useState } from "react";

const SETTINGS = [
  ["Model", "Balanced"],
  ["Tone", "Friendly"],
  ["Can read", "Records, Notes, Email"],
];

export default function CollapsibleWithSwitch() {
  const [enabled, setEnabled] = useState(true);
  return (
    <Collapsible className="w-full max-w-md rounded-xl border border-border-muted bg-card">
      <div className="flex items-center gap-3 p-2 ps-3">
        {/* The trigger and the switch are siblings: a control inside the
            trigger button would be a button inside a button. */}
        <CollapsibleTrigger className="group/card flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg p-1 text-start outline-hidden focus-visible:outline-2 focus-visible:outline-ring/50">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
            <SparklesIcon aria-hidden="true" className="size-4" />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="font-medium text-sm">Assistant</span>
            <span className="text-muted-foreground text-sm">
              {enabled ? "Balanced · 3 data sources" : "Off"}
            </span>
          </span>
          <ChevronDownIcon
            aria-hidden="true"
            className="ms-auto size-4 shrink-0 text-muted-foreground transition-[rotate] duration-(--duration-base) ease-(--ease-ks-out) group-data-panel-open/card:rotate-180"
          />
        </CollapsibleTrigger>
        <Switch
          aria-label="Assistant on"
          checked={enabled}
          onCheckedChange={setEnabled}
        />
      </div>
      <CollapsibleContent>
        <dl className="flex flex-col gap-2 border-border-muted border-t p-4 text-sm">
          {SETTINGS.map(([term, value]) => (
            <div className="flex justify-between gap-4" key={term}>
              <dt>{term}</dt>
              <dd className="text-muted-foreground">{value}</dd>
            </div>
          ))}
        </dl>
      </CollapsibleContent>
    </Collapsible>
  );
}
