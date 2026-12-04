import type { ReactNode } from "react";

/**
 * A trigger label as wide as the longest of its options. The controls share
 * one wrapping row, so a trigger that resized with its value moved every
 * control after it, and on a phone could wrap the row and grow the panel.
 * The other labels sit hidden in the same grid cell; only their width
 * counts.
 */
export function SteadyLabel({
  children,
  labels,
}: {
  children: ReactNode;
  labels: readonly string[];
}) {
  return (
    <span className="grid min-w-0 text-left">
      {labels.map((label) => (
        <span
          aria-hidden="true"
          className="invisible col-start-1 row-start-1 whitespace-nowrap"
          key={label}
        >
          {label}
        </span>
      ))}
      <span className="col-start-1 row-start-1 min-w-0">{children}</span>
    </span>
  );
}
