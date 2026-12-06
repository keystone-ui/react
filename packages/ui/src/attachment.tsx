"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";
import {
  FileArchive,
  FileAudio,
  FileCode,
  File as FileIcon,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  type LucideIcon,
  X as XIcon,
} from "lucide-react";
import type * as React from "react";
import { Children } from "react";
import { Button } from "./button";
import { cn } from "./utils";

/*
 * A file in a chat: a chip in the prompt before it is sent, or a card in a
 * message after. `state` drives the look: `idle` (picked, not uploaded yet)
 * is dashed, `uploading` and `processing` shimmer the name, `error` turns
 * the media and description destructive.
 *
 * Adapted from shadcn/ui's Attachment (MIT). Keystone adds
 * `AttachmentProgress`, `AttachmentRemove`, `AttachmentFileIcon` and
 * `formatFileSize`.
 */

type AttachmentState = "idle" | "uploading" | "processing" | "error" | "done";

const attachmentVariants = cva(
  "group/attachment relative flex w-fit min-w-0 max-w-full shrink-0 flex-wrap rounded-xl border bg-card text-card-foreground transition-[background-color,border-color] duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1)) focus-within:ring-1 focus-within:ring-ring/50 has-[>a,>button]:active:bg-muted/50 has-[>a,>button]:hover:bg-muted/50 data-[state=error]:border-destructive/30 data-[state=idle]:border-dashed",
  {
    variants: {
      size: {
        default:
          "gap-2 text-sm has-data-[slot=attachment-media]:p-2 has-data-[slot=attachment-content]:px-2.5 has-data-[slot=attachment-content]:py-2",
        sm: "gap-2.5 text-xs has-data-[slot=attachment-media]:p-1.5 has-data-[slot=attachment-content]:px-2 has-data-[slot=attachment-content]:py-1.5",
        xs: "gap-1.5 rounded-lg text-xs has-data-[slot=attachment-media]:p-1 has-data-[slot=attachment-content]:px-1.5 has-data-[slot=attachment-content]:py-1",
      },
      orientation: {
        // A minimum wider than the container would win over `max-w-full`.
        horizontal: "min-w-[min(10rem,100%)] items-center",
        vertical: "w-24 flex-col has-data-[slot=attachment-content]:w-30",
      },
    },
    defaultVariants: {
      size: "default",
      orientation: "horizontal",
    },
  }
);

interface AttachmentProps
  extends React.ComponentProps<"div">,
    VariantProps<typeof attachmentVariants> {
  /**
   * Where the file is in its upload. Sets `data-state` for styling.
   * @default "done"
   */
  state?: AttachmentState;
}

function Attachment({
  className,
  orientation = "horizontal",
  size = "default",
  state = "done",
  ...props
}: AttachmentProps) {
  return (
    <div
      className={cn(attachmentVariants({ size, orientation }), className)}
      data-orientation={orientation}
      data-size={size}
      data-slot="attachment"
      data-state={state}
      {...props}
    />
  );
}

const attachmentMediaVariants = cva(
  "relative flex aspect-square w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-foreground group-data-[orientation=vertical]/attachment:w-full group-data-[size=sm]/attachment:w-8 group-data-[size=xs]/attachment:w-7 group-data-[size=xs]/attachment:rounded-md group-data-[state=error]/attachment:bg-destructive/10 group-data-[state=error]/attachment:text-destructive [&_svg:not([class*='size-'])]:size-4 group-data-[orientation=vertical]/attachment:[&_svg:not([class*='size-'])]:size-6 group-data-[size=xs]/attachment:[&_svg:not([class*='size-'])]:size-3.5 [&_svg]:pointer-events-none",
  {
    variants: {
      variant: {
        icon: "",
        image:
          "opacity-60 group-data-[state=done]/attachment:opacity-100 group-data-[state=idle]/attachment:opacity-100 *:[img]:aspect-square *:[img]:w-full *:[img]:object-cover",
      },
    },
    defaultVariants: {
      variant: "icon",
    },
  }
);

interface AttachmentMediaProps
  extends React.ComponentProps<"div">,
    VariantProps<typeof attachmentMediaVariants> {}

/**
 * The square at the start: a file-type icon (`variant="icon"`) or an image
 * thumbnail (`variant="image"` around an `img`). An image dims until the
 * upload is done.
 */
function AttachmentMedia({
  className,
  variant = "icon",
  ...props
}: AttachmentMediaProps) {
  return (
    <div
      className={cn(attachmentMediaVariants({ variant }), className)}
      data-slot="attachment-media"
      data-variant={variant}
      {...props}
    />
  );
}

/** The column holding the title, description and progress. */
function AttachmentContent({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "min-w-0 max-w-full flex-1 leading-tight group-data-[orientation=vertical]/attachment:px-1",
        className
      )}
      data-slot="attachment-content"
      {...props}
    />
  );
}

/**
 * The text a `title` can repeat: the string and number children, joined,
 * with whitespace collapsed. Elements are skipped.
 */
function textOf(children: React.ReactNode): string | undefined {
  let text = "";
  for (const child of Children.toArray(children)) {
    if (typeof child === "string" || typeof child === "number") {
      text += child;
    }
  }
  return text.replace(/\s+/g, " ").trim() || undefined;
}

// Same bound as FileUploadItemName: a dot further from the end than this is
// part of the name ("Q3 v2.final draft"), not an extension.
const EXTENSION_BOUND = 8;

/** A file name split before its extension, or null when it has none. */
function splitFileName(name: string) {
  const dot = name.lastIndexOf(".");
  if (dot <= 0 || dot === name.length - 1) {
    return null;
  }
  const extension = name.slice(dot);
  if (extension.length > EXTENSION_BOUND) {
    return null;
  }
  return { base: name.slice(0, dot), extension };
}

/**
 * Same as FileUploadItemName: how much of a long name stays in view before
 * its extension, in graphemes, enough for "v12", "(2)" or "_edited", where
 * copies of a file usually differ.
 */
const NAME_TAIL = 8;
/**
 * The fewest graphemes the start keeps for the name to be split. The start
 * holds at least an ellipsis (1em) when cut, and five graphemes are about
 * that wide, so a short start never leaves a gap before the tail.
 */
const NAME_HEAD_MIN = 5;
const graphemes =
  typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;

/**
 * `text` split before its last `NAME_TAIL` graphemes, or null when the start
 * would keep fewer than `NAME_HEAD_MIN`.
 */
function splitTail(text: string) {
  const parts = graphemes
    ? Array.from(graphemes.segment(text), (part) => part.segment)
    : Array.from(text);
  if (parts.length < NAME_TAIL + NAME_HEAD_MIN) {
    return null;
  }
  return {
    head: parts.slice(0, -NAME_TAIL).join(""),
    tail: parts.slice(-NAME_TAIL).join(""),
  };
}

/**
 * The file name, on one line. A name with an extension is cut in the
 * middle: the start gives way first, while its last few characters and the
 * extension stay in view, so "IMG_2025…t_edited.HEIC" and
 * "IMG_2025…d_edited.HEIC" still read as two files. The full name is the
 * `title`. Shimmers while uploading.
 */
function AttachmentTitle({
  children,
  className,
  title,
  ...props
}: React.ComponentProps<"span">) {
  const text = textOf(children);
  const parts = typeof children === "string" ? splitFileName(children) : null;
  const cut = parts ? splitTail(parts.base) : null;
  return (
    <span
      className={cn(
        "group-data-[state=processing]/attachment:ks-shimmer group-data-[state=uploading]/attachment:ks-shimmer min-w-0 max-w-full font-medium",
        parts ? "flex" : "block truncate",
        className
      )}
      data-slot="attachment-title"
      title={title ?? text}
      {...props}
    >
      {parts ? (
        // The name keeps its own direction, so a Latin name in an RTL
        // message still reads base then extension. The start of the base
        // gives way first, down to room for its ellipsis (1em), then its
        // tail (capped at the rest, so the two add no minimum width); the
        // extension is cut only when the card is narrower than the extension
        // itself. `whitespace-pre` keeps a space
        // at the cut, which each span would otherwise drop at its edge.
        <span className="flex min-w-0" dir="auto">
          {cut ? (
            <span className="flex min-w-0">
              <span className="min-w-[min(1em,100%)] overflow-hidden text-ellipsis whitespace-pre">
                {cut.head}
              </span>
              <span className="max-w-[max(0px,calc(100%-1em))] shrink-0 overflow-hidden text-ellipsis whitespace-pre">
                {cut.tail}
              </span>
            </span>
          ) : (
            <span className="min-w-0 truncate">{parts.base}</span>
          )}
          <span className="max-w-full shrink-0 truncate">
            {parts.extension}
          </span>
        </span>
      ) : (
        children
      )}
    </span>
  );
}

/**
 * The size, type or status line, with its text as the `title` when cut.
 * In the error state it is destructive and wraps, so the reason reads in
 * full. It wraps between words, hyphenating a word too long for the line
 * where the page's `lang` allows: on a phone at 200% text the column beside
 * the media is a few letters wide, and `wrap-anywhere` cut "Upload" and
 * "exceeds" at any letter.
 */
function AttachmentDescription({
  children,
  className,
  title,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "group-data-[state=error]/attachment:wrap-break-word mt-0.5 block min-w-0 max-w-full truncate text-muted-foreground text-xs group-data-[state=error]/attachment:hyphens-auto group-data-[state=error]/attachment:whitespace-normal group-data-[state=error]/attachment:text-destructive",
        className
      )}
      data-slot="attachment-description"
      title={title ?? textOf(children)}
      {...props}
    >
      {children}
    </span>
  );
}

interface AttachmentProgressProps
  extends Omit<React.ComponentProps<"div">, "children"> {
  /**
   * Percent uploaded, 0 to 100. Omit for an upload of unknown length; a
   * value that is not a finite number (`loaded / total` while `total` is 0)
   * reads the same way.
   */
  value?: number;
}

/**
 * A thin upload bar under the title. Give it an `aria-label` that names the
 * file ("Uploading report.pdf"); without a `value` it is indeterminate.
 */
function AttachmentProgress({
  className,
  value,
  ...props
}: AttachmentProgressProps) {
  const clamped =
    value !== undefined && Number.isFinite(value)
      ? Math.min(100, Math.max(0, value))
      : undefined;
  return (
    <div
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={clamped === undefined ? undefined : Math.round(clamped)}
      className={cn(
        "relative mt-1.5 h-1 w-full overflow-hidden rounded-full bg-muted",
        className
      )}
      data-indeterminate={clamped === undefined ? "" : undefined}
      data-slot="attachment-progress"
      role="progressbar"
      {...props}
    >
      <div
        className={cn(
          "h-full rounded-full bg-primary transition-[width] duration-(--duration-base,180ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))",
          clamped === undefined && "w-1/3 animate-pulse"
        )}
        data-slot="attachment-progress-indicator"
        style={clamped === undefined ? undefined : { width: `${clamped}%` }}
      />
    </div>
  );
}

/**
 * The buttons at the end (remove, retry). On a vertical card they float over
 * the top end corner of the image.
 */
function AttachmentActions({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "relative z-20 flex shrink-0 items-center group-data-[orientation=vertical]/attachment:absolute group-data-[orientation=vertical]/attachment:end-3 group-data-[orientation=vertical]/attachment:top-3 group-data-[orientation=vertical]/attachment:gap-1",
        className
      )}
      data-slot="attachment-actions"
      {...props}
    />
  );
}

/** An icon button in `AttachmentActions`. Give it an `aria-label`. */
function AttachmentAction({
  size = "icon-xs",
  variant = "ghost",
  ...props
}: React.ComponentProps<typeof Button>) {
  return (
    <Button
      data-slot="attachment-action"
      size={size}
      variant={variant}
      {...props}
    />
  );
}

interface AttachmentRemoveProps
  extends React.ComponentProps<typeof AttachmentAction> {
  /**
   * The file's name, read into the accessible name: "Remove report.pdf".
   * An explicit `aria-label` wins.
   */
  name?: string;
}

/** The remove button: an `X` named "Remove {name}". */
function AttachmentRemove({
  children,
  name,
  "aria-label": ariaLabel,
  ...props
}: AttachmentRemoveProps) {
  return (
    <AttachmentAction
      aria-label={ariaLabel ?? (name ? `Remove ${name}` : "Remove attachment")}
      data-slot="attachment-remove"
      {...props}
    >
      {children ?? <XIcon aria-hidden="true" />}
    </AttachmentAction>
  );
}

/**
 * Makes the whole card pressable (open a preview, download) without nesting
 * the actions inside it. Renders a `button` stretched over the card; pass
 * `render={<a href="…" />}` for a link, and an `aria-label`.
 */
function AttachmentTrigger({
  className,
  render,
  type,
  ...props
}: useRender.ComponentProps<"button">) {
  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        type: render ? type : (type ?? "button"),
        className: cn(
          "absolute inset-0 z-10 cursor-pointer rounded-[inherit] outline-none",
          className
        ),
      },
      props
    ),
    render,
    state: {
      slot: "attachment-trigger",
    },
  });
}

/**
 * A row of attachments that scrolls sideways and snaps, with the edges
 * fading where there is more to see.
 */
function AttachmentGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "ks-scroll-fade-x flex min-w-0 snap-x snap-mandatory scroll-px-1 gap-3 overflow-x-auto overscroll-x-contain py-1 [scrollbar-width:none] *:data-[slot=attachment]:flex-none *:data-[slot=attachment]:snap-start [&::-webkit-scrollbar]:hidden",
        className
      )}
      data-slot="attachment-group"
      {...props}
    />
  );
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const SIZE_UNITS = ["B", "KB", "MB", "GB", "TB"] as const;

/**
 * A byte count as people read it, in decimal units: `1234567` is "1.2 MB".
 * The same steps as FileUpload's sizes, except that kilobytes are "KB"
 * here and "kB" there.
 */
function formatFileSize(bytes: number, locale?: string) {
  let value = Math.max(0, bytes);
  let unit = 0;
  while (value >= 1000 && unit < SIZE_UNITS.length - 1) {
    value /= 1000;
    unit += 1;
  }
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value)} ${SIZE_UNITS[unit]}`;
}

const CODE_EXTENSIONS =
  /\.(c|cpp|cs|css|go|html?|java|jsx?|json|kt|mjs|php|py|rb|rs|scss|sh|sql|swift|tsx?|vue|xml|ya?ml)$/i;
const SHEET_EXTENSIONS = /\.(csv|numbers|ods|tsv|xlsx?)$/i;
const ARCHIVE_EXTENSIONS = /\.(7z|bz2|gz|rar|tar|tgz|zip)$/i;
const TEXT_EXTENSIONS = /\.(docx?|md|odt|pdf|rtf|txt)$/i;

/** The lucide icon for a file, from its MIME type, then its extension. */
function getFileIcon(file: { name?: string; type?: string }): LucideIcon {
  const type = file.type ?? "";
  const name = file.name ?? "";
  if (type.startsWith("image/")) {
    return FileImage;
  }
  if (type.startsWith("video/")) {
    return FileVideo;
  }
  if (type.startsWith("audio/")) {
    return FileAudio;
  }
  if (SHEET_EXTENSIONS.test(name) || type.includes("spreadsheet")) {
    return FileSpreadsheet;
  }
  if (ARCHIVE_EXTENSIONS.test(name) || type.includes("zip")) {
    return FileArchive;
  }
  if (CODE_EXTENSIONS.test(name)) {
    return FileCode;
  }
  if (
    TEXT_EXTENSIONS.test(name) ||
    type.startsWith("text/") ||
    type === "application/pdf"
  ) {
    return FileText;
  }
  return FileIcon;
}

interface AttachmentFileIconProps extends React.ComponentProps<"svg"> {
  /** The file, or anything with its `name` and MIME `type`. */
  file: { name?: string; type?: string };
}

/** The file-type icon for `file`, decorative. Put it in `AttachmentMedia`. */
function AttachmentFileIcon({ file, ...props }: AttachmentFileIconProps) {
  const Icon = getFileIcon(file);
  return (
    <Icon aria-hidden="true" data-slot="attachment-file-icon" {...props} />
  );
}

export type {
  AttachmentFileIconProps,
  AttachmentMediaProps,
  AttachmentProgressProps,
  AttachmentProps,
  AttachmentRemoveProps,
  AttachmentState,
};
export {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentFileIcon,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentProgress,
  AttachmentRemove,
  AttachmentTitle,
  AttachmentTrigger,
  attachmentVariants,
  formatFileSize,
  getFileIcon,
};
