"use client";

import {
  Progress,
  ProgressIndicator,
  ProgressLabel,
  ProgressTrack,
} from "@keystoneui/react/progress";
import { cn } from "@keystoneui/react/utils";

import { usageTone } from "./billing-model";

/**
 * How much of an allowance is used: a label, "used of limit" in figures, a
 * bar that turns amber from 80% and red at the limit, and a line underneath
 * for the forecast or a hint. The figures are formatted by the caller, so a
 * meter can count seats, gigabytes or requests.
 */
export function UsageMeter({
  className,
  format = (n) => n.toLocaleString("en-GB"),
  hint,
  label,
  limit,
  used,
}: {
  className?: string;
  format?: (value: number) => string;
  hint?: React.ReactNode;
  label: string;
  limit: number;
  used: number;
}) {
  const tone = usageTone(used, limit);
  const percent = limit > 0 ? Math.min(100, (used / limit) * 100) : 100;
  return (
    <Progress
      className={cn("gap-1.5", className)}
      color={tone}
      data-slot="usage-meter"
      getAriaValueText={() => `${format(used)} of ${format(limit)}`}
      value={percent}
    >
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <ProgressLabel className="font-medium">{label}</ProgressLabel>
        <span className="text-muted-foreground tabular-nums">
          <span
            className={cn(
              "text-foreground",
              tone === "destructive" && "text-destructive"
            )}
          >
            {format(used)}
          </span>{" "}
          of {format(limit)}
        </span>
      </div>
      <ProgressTrack>
        <ProgressIndicator />
      </ProgressTrack>
      {hint ? (
        <p
          className={cn(
            "text-muted-foreground text-xs",
            tone === "warning" && "text-(--warning-text,var(--warning))",
            tone === "destructive" && "text-destructive"
          )}
        >
          {hint}
        </p>
      ) : null}
    </Progress>
  );
}
