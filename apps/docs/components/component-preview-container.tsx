"use client";

import { Button } from "@keystoneui/react/button";
import { ChevronDown } from "lucide-react";
import type React from "react";
import { useState } from "react";

import { V0Logo } from "@/components/v0-logo";
import { cn } from "@/lib/cn";
import { openInV0Href } from "@/lib/open-in-v0";

interface ComponentPreviewContainerProps
  extends React.HTMLAttributes<HTMLDivElement> {
  /** The highlighted source block; omitted when `hideCode` is set. */
  code?: React.ReactNode;
  description?: string;
  hideCode?: boolean;
  name: string;
}

export function ComponentPreviewContainer({
  children,
  className,
  code,
  description,
  hideCode = false,
  name,
  ...props
}: ComponentPreviewContainerProps) {
  const [expanded, setExpanded] = useState(false);
  const Component = children;
  const Code = code;

  const v0Href = openInV0Href(name);

  return (
    <div
      className={cn("not-prose group relative my-6 w-full", className)}
      data-name={name}
      {...props}
    >
      {description && (
        <p className="mb-2 text-fd-muted-foreground text-sm">{description}</p>
      )}

      {/* Toolbar (only when v0 is configured) */}
      {v0Href && (
        <div className="flex flex-wrap items-center gap-2 rounded-t-xl border border-b-0 bg-fd-card px-3 py-2">
          <span className="font-mono text-fd-muted-foreground text-xs">
            {name}
          </span>
          <Button
            className="ml-auto"
            render={
              // biome-ignore lint/a11y/useAnchorContent: children are forwarded by Base UI's render prop
              <a href={v0Href} rel="noreferrer" target="_blank" />
            }
            size="sm"
            variant="default"
          >
            Open in <V0Logo className="size-5" />
          </Button>
        </div>
      )}

      {/* Preview Section. `data-demo` keeps the docs' own touch styles
          (global.css) off the demo, so it behaves as it does installed. */}
      <div
        className={cn(
          "flex min-h-[200px] w-full items-center justify-center overflow-hidden border border-b-0 bg-fd-background p-6 sm:p-10",
          !v0Href && "rounded-t-xl",
          hideCode && !Code && "rounded-b-xl border-b"
        )}
        data-demo=""
      >
        {Component}
      </div>

      {/* Code Section */}
      {!hideCode && Code && (
        <div className="relative overflow-hidden rounded-b-xl border">
          <div
            className={cn(
              // `interpolate-size` lets the height tween to `auto`, so the
              // animation covers the real distance instead of racing to a
              // 2000px max-height; browsers without it switch instantly.
              // The library's Accordion and Collapsible timing.
              "overflow-hidden transition-[height] duration-(--duration-base) ease-(--ease-ks-out) [interpolate-size:allow-keywords]",
              expanded ? "h-auto" : "h-[140px]"
            )}
          >
            {Code}
          </div>

          {/* Expand/Collapse gradient overlay + button */}
          <div
            className={cn(
              "absolute inset-x-0 bottom-0 flex items-end justify-center",
              expanded
                ? "h-10 bg-transparent"
                : "h-24 bg-linear-to-t from-fd-card to-transparent"
            )}
          >
            {/* The press is Button's, on Button's timing. */}
            <button
              className="mb-2 inline-flex cursor-pointer items-center gap-1 rounded-lg border bg-fd-card px-3 py-1.5 font-medium text-fd-muted-foreground text-xs shadow-sm transition-[scale,background-color,color] duration-(--duration-fast) ease-(--ease-ks-out) hover:bg-fd-accent hover:text-fd-accent-foreground active:scale-[0.98] active:bg-fd-accent active:text-fd-accent-foreground"
              onClick={() => setExpanded((prev) => !prev)}
              type="button"
            >
              {expanded ? "Collapse" : "Expand"}
              <ChevronDown
                className={cn(
                  "size-3 transition-transform duration-(--duration-base) ease-(--ease-ks-out)",
                  expanded && "rotate-180"
                )}
              />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
