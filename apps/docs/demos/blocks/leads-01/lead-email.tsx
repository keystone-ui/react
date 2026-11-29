"use client";

import { Button } from "@keystoneui/react/button";
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "@keystoneui/react/combobox";
import { Drawer, DrawerContent } from "@keystoneui/react/drawer";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@keystoneui/react/dropdown-menu";
import { Input } from "@keystoneui/react/input";
import { Modal, ModalContent } from "@keystoneui/react/modal";
import { Spinner } from "@keystoneui/react/spinner";
import { Textarea } from "@keystoneui/react/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@keystoneui/react/tooltip";
import { cn } from "@keystoneui/react/utils";
import {
  Plus as AddIcon,
  Paperclip as AttachIcon,
  ChevronDown as ChevronDownIcon,
  X as CloseIcon,
  Trash2 as DiscardIcon,
  PanelRight as DrawerIcon,
  Maximize2 as ExpandIcon,
  Maximize as FullScreenIcon,
  Minus as MinimizeIcon,
  PictureInPicture2 as PopUpIcon,
  Send as SendIcon,
  Sparkles as SparklesIcon,
  FileText as TemplateIcon,
} from "lucide-react";
import {
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { GradientAvatar } from "./lead-avatar";
import { CURRENT_USER, type Lead, OWNERS } from "./mock-leads";

/** Teammates the recipient rows suggest besides the lead's contact and the
 * lead owners. */
const TEAMMATES = ["Priya Raman", "Tom Becker"];

/** An email sent from a record page. Newest first in the lead's list. */
export interface SentEmail {
  /** When it went out, in the timeline's words: "Today". */
  at: string;
  attachments: string[];
  bcc: string[];
  body: string;
  cc: string[];
  id: string;
  subject: string;
  to: string[];
}

type ComposerMode = "popup" | "drawer" | "full";

const MODES: { icon: typeof PopUpIcon; label: string; value: ComposerMode }[] =
  [
    { icon: PopUpIcon, label: "Pop-up", value: "popup" },
    { icon: DrawerIcon, label: "Drawer", value: "drawer" },
    { icon: FullScreenIcon, label: "Full screen", value: "full" },
  ];

const firstName = (name: string) => name.split(" ")[0] ?? name;

/** "Run the product demo" reads as "run the product demo" mid-sentence. */
const midSentence = (text: string) =>
  text.charAt(0).toLowerCase() + text.slice(1);

/**
 * The canned draft "Draft with AI" writes: a greeting, the lead's next step
 * as the ask, and a sign-off from you. Swap it for a call to your model.
 */
export function draftEmail(lead: Lead) {
  return [
    `Hi ${firstName(lead.contact.name)},`,
    "",
    `Thanks again for your time on ${lead.company}'s evaluation. To keep things moving, I'd like to ${midSentence(lead.nextStep)}.`,
    "",
    "Would one of your next few days work for that? Happy to fit around your team's schedule.",
    "",
    "Best,",
    firstName(CURRENT_USER),
  ].join("\n");
}

/** Templates fill the subject and the body; the lead fills the blanks. */
export const EMAIL_TEMPLATES: {
  body: (lead: Lead) => string;
  label: string;
  subject: (lead: Lead) => string;
}[] = [
  {
    body: (lead) =>
      `Hi ${firstName(lead.contact.name)},\n\nFollowing up on our last conversation. Is there anything I can answer to help ${lead.company} decide?\n\nBest,\n${firstName(CURRENT_USER)}`,
    label: "Follow-up",
    subject: (lead) => `Following up: ${lead.company}`,
  },
  {
    body: (lead) =>
      `Hi ${firstName(lead.contact.name)},\n\nAs promised, here is pricing for the ${lead.record.plan} plan at ${lead.record.seats} seats. The quote is attached, and I'm happy to walk your team through it.\n\nBest,\n${firstName(CURRENT_USER)}`,
    label: "Pricing",
    subject: (lead) => `Pricing for ${lead.company}`,
  },
  {
    body: (lead) =>
      `Hi ${firstName(lead.contact.name)},\n\nCould we find 30 minutes this week? I'd like to ${midSentence(lead.nextStep)}. Let me know a time that suits you.\n\nBest,\n${firstName(CURRENT_USER)}`,
    label: "Meeting request",
    subject: () => "Time for a quick call?",
  },
  {
    body: (lead) =>
      `Hi ${firstName(lead.contact.name)},\n\nChecking in to see how things are going at ${lead.company}. Anything new on your side?\n\nBest,\n${firstName(CURRENT_USER)}`,
    label: "Check-in",
    subject: () => "Checking in",
  },
];

interface EmailComposerProps {
  lead: Lead;
  /** Closes the composer; the draft goes with it. */
  onClose: () => void;
  onSend: (email: SentEmail) => void;
}

/**
 * A new-email composer for a lead, prefilled with the lead's contact. It
 * opens as a pop-up docked to the bottom corner and the page stays usable;
 * the header menu reopens the same draft as a side drawer, full screen, or a
 * minimized bar. Mount it to open it and unmount it to close it.
 */
export function EmailComposer({ lead, onClose, onSend }: EmailComposerProps) {
  const [mode, setMode] = useState<ComposerMode>("popup");
  const [minimized, setMinimized] = useState(false);
  const [to, setTo] = useState<string[]>([lead.contact.name]);
  const [cc, setCc] = useState<string[]>([]);
  const [bcc, setBcc] = useState<string[]>([]);
  const [showCopies, setShowCopies] = useState(false);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [files, setFiles] = useState<string[]>([]);
  const [drafting, setDrafting] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);

  const subjectRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const expandRef = useRef<HTMLButtonElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const ccRef = useRef<HTMLInputElement>(null);
  const subjectId = useId();
  const draftTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const frameRef = useRef<HTMLDivElement>(null);
  const { dock, dragging, frame, startMove, startResize } =
    useWindowFrame(frameRef);

  useEffect(() => () => clearTimeout(draftTimer.current), []);

  // Focus follows the draft into whichever shell shows it: the subject while
  // it is empty, then the body; the expand button on the minimized bar.
  // biome-ignore lint/correctness/useExhaustiveDependencies: once per shell
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      if (minimized) {
        expandRef.current?.focus();
      } else if (subjectRef.current?.value) {
        bodyRef.current?.focus();
      } else {
        subjectRef.current?.focus();
      }
    });
    return () => cancelAnimationFrame(id);
  }, [mode, minimized]);

  const suggestions = [
    ...new Set([lead.contact.name, lead.owner, ...OWNERS, ...TEAMMATES]),
  ].filter((name) => name !== CURRENT_USER);

  const canSend =
    to.length + cc.length + bcc.length > 0 &&
    (subject.trim() !== "" || body.trim() !== "");

  const send = () => {
    if (!canSend) {
      return;
    }
    onSend({
      at: "Today",
      attachments: files,
      bcc,
      body: body.trim(),
      cc,
      id: `${Date.now()}`,
      subject: subject.trim() || "(no subject)",
      to,
    });
  };

  const draftWithAi = () => {
    setDrafting(true);
    draftTimer.current = setTimeout(() => {
      setBody(draftEmail(lead));
      setDrafting(false);
      bodyRef.current?.focus();
    }, 600);
  };

  // Escape closes the composer from inside it. An open menu or suggestion
  // list takes its own Escape first, and preventDefault keeps the record
  // page's listener from also closing the lead.
  // A native listener rather than onKeyDown: React bubbles events out of
  // portaled menus into their React parents, and this only wants keys
  // pressed inside the composer's own DOM.
  const escapeState = useRef({ menuOpen, onClose, templatesOpen });
  escapeState.current = { menuOpen, onClose, templatesOpen };
  const escapeRef = useCallback((node: HTMLElement | null) => {
    if (!node) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      const state = escapeState.current;
      if (
        event.key !== "Escape" ||
        event.defaultPrevented ||
        state.menuOpen ||
        state.templatesOpen ||
        (event.target instanceof HTMLElement &&
          event.target.getAttribute("aria-expanded") === "true")
      ) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      state.onClose();
    };
    node.addEventListener("keydown", onKeyDown);
    return () => node.removeEventListener("keydown", onKeyDown);
  }, []);

  const ModeIcon =
    MODES.find((entry) => entry.value === mode)?.icon ?? PopUpIcon;

  // Only the pop-up moves; the drawer and full screen keep their place.
  const movable = mode === "popup";
  const header = (
    // Moving the pop-up is a pointer nicety: nothing depends on it, so it has
    // no keyboard counterpart, and the header stays a plain container.
    // biome-ignore lint/a11y/noStaticElementInteractions: see above
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: see above
    <div
      className={cn(
        "flex h-12 shrink-0 items-center gap-1 border-b ps-4 pe-2",
        movable &&
          "sm:cursor-grab sm:touch-none sm:select-none sm:active:cursor-grabbing"
      )}
      onDoubleClick={movable ? dock : undefined}
      onPointerDown={movable ? startMove : undefined}
    >
      <h2 className="me-auto font-medium text-sm">New email</h2>
      <DropdownMenu onOpenChange={setMenuOpen} open={menuOpen}>
        <Tooltip>
          <TooltipTrigger
            render={
              <DropdownMenuTrigger
                render={
                  <Button
                    aria-label="Open as"
                    className="gap-1 px-2"
                    size="sm"
                    variant="ghost"
                  />
                }
              />
            }
          >
            <ModeIcon aria-hidden />
            <ChevronDownIcon aria-hidden className="size-3.5" />
          </TooltipTrigger>
          <TooltipContent>Open as</TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Open as</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              onValueChange={(value) => {
                setMode(value as ComposerMode);
                setMinimized(false);
              }}
              value={mode}
            >
              {MODES.map((entry) => (
                <DropdownMenuRadioItem key={entry.value} value={entry.value}>
                  <entry.icon aria-hidden />
                  {entry.label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setMinimized(true)}>
            <MinimizeIcon aria-hidden />
            Minimize
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <IconButton label="Close" onClick={onClose}>
        <CloseIcon />
      </IconButton>
    </div>
  );

  const content = (
    <div className="flex min-h-0 flex-1 flex-col text-sm" ref={escapeRef}>
      {header}
      <RecipientRow
        label="To"
        onChange={setTo}
        suggestions={suggestions}
        trailing={
          showCopies ? null : (
            <Button
              className="text-muted-foreground"
              onClick={() => {
                // The button goes away, so focus moves on to the Cc field.
                setShowCopies(true);
                requestAnimationFrame(() => ccRef.current?.focus());
              }}
              size="xs"
              variant="ghost"
            >
              Cc/Bcc
            </Button>
          )
        }
        value={to}
      />
      {showCopies ? (
        <>
          <RecipientRow
            inputRef={ccRef}
            label="Cc"
            onChange={setCc}
            suggestions={suggestions}
            value={cc}
          />
          <RecipientRow
            label="Bcc"
            onChange={setBcc}
            suggestions={suggestions}
            value={bcc}
          />
        </>
      ) : null}
      <div className="flex min-h-10 shrink-0 items-center gap-3 border-b px-4">
        <label
          className="w-14 shrink-0 text-muted-foreground"
          htmlFor={subjectId}
        >
          Subject
        </label>
        <Input
          className="h-10 rounded-none border-0 bg-transparent px-0 shadow-none focus:border-0 focus:ring-0"
          id={subjectId}
          onChange={(event) => setSubject(event.target.value)}
          placeholder="What's it about?"
          ref={subjectRef}
          value={subject}
        />
      </div>
      <Textarea
        aria-label="Message"
        className="field-sizing-fixed min-h-32 flex-1 rounded-none border-0 bg-transparent px-4 py-3 shadow-none focus:border-0 focus:ring-0"
        onChange={(event) => setBody(event.target.value)}
        placeholder="Write your email…"
        ref={bodyRef}
        value={body}
      />
      {files.length > 0 ? (
        <ul
          aria-label="Attachments"
          className="flex flex-wrap gap-1.5 px-4 pb-2"
        >
          {files.map((file) => (
            <li
              className="flex h-6 max-w-56 items-center gap-1 rounded-md border bg-muted/50 ps-2 pe-0.5 text-xs"
              key={file}
            >
              <AttachIcon
                aria-hidden
                className="size-3 shrink-0 text-muted-foreground"
              />
              <span className="truncate">{file}</span>
              <Button
                aria-label={`Remove ${file}`}
                className="size-5"
                onClick={() => {
                  setFiles((current) =>
                    current.filter((name) => name !== file)
                  );
                  bodyRef.current?.focus();
                }}
                size="icon-xs"
                variant="ghost"
              >
                <CloseIcon className="size-3" />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="flex shrink-0 items-center gap-2 border-t px-3 py-2.5">
        <Button disabled={!canSend} onClick={send} size="sm">
          <SendIcon aria-hidden />
          Send
        </Button>
        <Button
          aria-busy={drafting}
          disabled={drafting}
          onClick={draftWithAi}
          size="sm"
          variant="outline"
        >
          {drafting ? <Spinner aria-hidden /> : <SparklesIcon aria-hidden />}
          Draft with AI
        </Button>
        <DropdownMenu onOpenChange={setTemplatesOpen} open={templatesOpen}>
          <DropdownMenuTrigger
            render={
              <Button aria-label="Templates" size="sm" variant="ghost">
                <TemplateIcon aria-hidden />
                <span className="max-sm:hidden">Templates</span>
              </Button>
            }
          />
          <DropdownMenuContent align="start" className="w-48" side="top">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Templates</DropdownMenuLabel>
              {EMAIL_TEMPLATES.map((template) => (
                <DropdownMenuItem
                  key={template.label}
                  onClick={() => {
                    setSubject(template.subject(lead));
                    setBody(template.body(lead));
                  }}
                >
                  {template.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <IconButton
          label="Attach files"
          onClick={() => fileRef.current?.click()}
        >
          <AttachIcon />
        </IconButton>
        <input
          aria-hidden
          className="hidden"
          multiple
          onChange={(event) => {
            const picked = Array.from(event.target.files ?? [], (f) => f.name);
            setFiles((current) => [...new Set([...current, ...picked])]);
            event.target.value = "";
          }}
          ref={fileRef}
          tabIndex={-1}
          type="file"
        />
        <IconButton className="ms-auto" label="Discard draft" onClick={onClose}>
          <DiscardIcon />
        </IconButton>
      </div>
    </div>
  );

  if (minimized) {
    const restore = () => setMinimized(false);
    return (
      <Docked>
        <div
          aria-label="New email"
          className="fixed end-4 bottom-4 z-(--z-drawer,40) flex h-12 w-72 max-w-[calc(100vw-2rem)] items-center gap-1 rounded-xl border bg-popover ps-1 pe-2 text-popover-foreground shadow-lg"
          ref={escapeRef}
          role="dialog"
        >
          <button
            className="me-auto min-w-0 flex-1 cursor-pointer truncate rounded-md px-3 py-1.5 text-start font-medium text-sm focus-visible:outline-2 focus-visible:outline-ring/50"
            onClick={restore}
            type="button"
          >
            {subject.trim() || "New email"}
          </button>
          <IconButton label="Expand" onClick={restore} ref={expandRef}>
            <ExpandIcon />
          </IconButton>
          <IconButton label="Close" onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </div>
      </Docked>
    );
  }

  if (mode === "drawer") {
    return (
      <Drawer
        onOpenChange={(open) => !open && onClose()}
        open
        swipeDirection="right"
      >
        <DrawerContent
          aria-label="New email"
          className="data-[swipe-direction=right]:w-full data-[swipe-direction=right]:sm:max-w-xl"
          finalFocus={false}
          initialFocus={subjectRef}
        >
          <TooltipProvider>{content}</TooltipProvider>
        </DrawerContent>
      </Drawer>
    );
  }

  if (mode === "full") {
    return (
      <Modal onOpenChange={(open) => !open && onClose()} open>
        <ModalContent
          aria-label="New email"
          className="flex h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:h-[calc(100dvh-4rem)] sm:max-w-[min(72rem,calc(100vw-4rem))]"
          finalFocus={false}
          initialFocus={subjectRef}
          scrollBehavior="inside"
          showCloseButton={false}
          size="full"
        >
          <TooltipProvider>{content}</TooltipProvider>
        </ModalContent>
      </Modal>
    );
  }

  // The pop-up: docked to the bottom corner, non-modal, the page usable
  // beside it. Full width along the bottom edge on a phone. Once dragged or
  // resized it sits at its own frame instead.
  return (
    <Docked>
      <div
        aria-label="New email"
        className={cn(
          "fixed z-(--z-drawer,40) flex flex-col border bg-popover text-popover-foreground shadow-lg",
          frame
            ? "rounded-xl"
            : "inset-x-0 bottom-0 h-[min(600px,calc(100dvh-4rem))] rounded-t-xl sm:inset-x-auto sm:end-4 sm:bottom-4 sm:w-[560px] sm:max-w-[calc(100vw-2rem)] sm:rounded-xl",
          dragging && "select-none"
        )}
        ref={frameRef}
        role="dialog"
        style={frame ?? undefined}
      >
        {/* The clipping lives on this inner box, not the dialog: a rounded,
            clipped box also clips where it can be clicked, which would cut
            the resize handles' corners off. */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[inherit]">
          {content}
        </div>
        {RESIZE_HANDLES.map(({ className, edge }) => (
          <div
            aria-hidden
            className={cn(
              "absolute z-10 hidden touch-none sm:block",
              className
            )}
            key={edge}
            onPointerDown={startResize(edge)}
          />
        ))}
      </div>
    </Docked>
  );
}

/** Where the pop-up sits once it has been moved or resized, in viewport px. */
interface Frame {
  height: number;
  left: number;
  top: number;
  width: number;
}

type Edge = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

/** The pop-up keeps this far inside the window. */
const GAP = 8;
/** Narrow enough to tuck aside, wide enough for the footer's five actions. */
const MIN_WIDTH = 480;
const MIN_HEIGHT = 360;
/** Below this the pop-up is a bottom sheet and neither moves nor resizes. */
const MOVABLE_QUERY = "(min-width: 40rem)";
/** Controls in the header keep their own clicks; the rest of it drags. */
const NOT_A_HANDLE = "button, input, a, [role=combobox]";

/**
 * Grab areas straddling the pop-up's edges and corners, 4px either side of
 * the border like a desktop window's. Physical sides on purpose: they track
 * the frame's left and top, which are viewport coordinates in either reading
 * direction.
 */
const RESIZE_HANDLES: { className: string; edge: Edge }[] = [
  { className: "inset-x-3 -top-1 h-2 cursor-ns-resize", edge: "n" },
  { className: "inset-x-3 -bottom-1 h-2 cursor-ns-resize", edge: "s" },
  { className: "inset-y-3 -right-1 w-2 cursor-ew-resize", edge: "e" },
  { className: "inset-y-3 -left-1 w-2 cursor-ew-resize", edge: "w" },
  { className: "-top-1 -right-1 size-4 cursor-nesw-resize", edge: "ne" },
  { className: "-top-1 -left-1 size-4 cursor-nwse-resize", edge: "nw" },
  { className: "-right-1 -bottom-1 size-4 cursor-nwse-resize", edge: "se" },
  { className: "-bottom-1 -left-1 size-4 cursor-nesw-resize", edge: "sw" },
];

/** `value` held between `min` and `max`; `min` wins when they cross. */
function within(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max));
}

/** A frame shrunk and moved back inside the window, after it resizes. */
function fitFrame(frame: Frame): Frame {
  const width = Math.min(frame.width, window.innerWidth - GAP * 2);
  const height = Math.min(frame.height, window.innerHeight - GAP * 2);
  return {
    height,
    left: within(frame.left, GAP, window.innerWidth - GAP - width),
    top: within(frame.top, GAP, window.innerHeight - GAP - height),
    width,
  };
}

function resizeFrame(start: Frame, edge: Edge, dx: number, dy: number) {
  const right = start.left + start.width;
  const bottom = start.top + start.height;
  const next = { ...start };
  if (edge.includes("e")) {
    next.width = within(
      start.width + dx,
      MIN_WIDTH,
      window.innerWidth - GAP - start.left
    );
  }
  if (edge.includes("s")) {
    next.height = within(
      start.height + dy,
      MIN_HEIGHT,
      window.innerHeight - GAP - start.top
    );
  }
  if (edge.includes("w")) {
    next.left = within(start.left + dx, GAP, right - MIN_WIDTH);
    next.width = right - next.left;
  }
  if (edge.includes("n")) {
    next.top = within(start.top + dy, GAP, bottom - MIN_HEIGHT);
    next.height = bottom - next.top;
  }
  return next;
}

/**
 * Lets the pop-up be dragged by its header and resized from its edges, like
 * a window. Until the first drag it stays docked in the corner by CSS; after
 * that it holds the frame it was left at, through mode switches and
 * minimizing, and is kept inside the window when the window resizes. On a
 * narrow screen it goes back to the docked bottom sheet. Double-clicking the
 * header docks it again.
 */
function useWindowFrame(ref: RefObject<HTMLElement | null>) {
  const [frame, setFrame] = useState<Frame | null>(null);
  const [dragging, setDragging] = useState(false);
  const moved = frame !== null;

  useEffect(() => {
    if (!moved) {
      return;
    }
    const onResize = () =>
      setFrame((current) =>
        current && window.matchMedia(MOVABLE_QUERY).matches
          ? fitFrame(current)
          : null
      );
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [moved]);

  /** Follows one pointer from press to release, passing on the distance. */
  const follow = (
    event: React.PointerEvent<HTMLElement>,
    next: (start: Frame, dx: number, dy: number) => Frame
  ) => {
    const box = ref.current?.getBoundingClientRect();
    if (
      event.button !== 0 ||
      !box ||
      !window.matchMedia(MOVABLE_QUERY).matches
    ) {
      return;
    }
    event.preventDefault();
    const start = frame ?? {
      height: box.height,
      left: box.left,
      top: box.top,
      width: box.width,
    };
    const target = event.currentTarget;
    const { clientX, clientY, pointerId } = event;
    try {
      // Keeps the moves coming when the pointer outruns the pop-up.
      target.setPointerCapture(pointerId);
    } catch {
      // Capture can fail on a pointer that has already gone; the drag then
      // ends on its own at the next release.
    }
    setDragging(true);
    const onMove = (move: PointerEvent) =>
      setFrame(next(start, move.clientX - clientX, move.clientY - clientY));
    const onEnd = () => {
      target.removeEventListener("pointermove", onMove);
      target.removeEventListener("pointerup", onEnd);
      target.removeEventListener("pointercancel", onEnd);
      setDragging(false);
    };
    target.addEventListener("pointermove", onMove);
    target.addEventListener("pointerup", onEnd);
    target.addEventListener("pointercancel", onEnd);
  };

  const startMove = (event: React.PointerEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest(NOT_A_HANDLE)) {
      return;
    }
    follow(event, (start, dx, dy) => ({
      ...start,
      left: within(start.left + dx, GAP, window.innerWidth - GAP - start.width),
      top: within(start.top + dy, GAP, window.innerHeight - GAP - start.height),
    }));
  };

  const startResize =
    (edge: Edge) => (event: React.PointerEvent<HTMLElement>) => {
      event.stopPropagation();
      follow(event, (start, dx, dy) => resizeFrame(start, edge, dx, dy));
    };

  const dock = (event: React.MouseEvent<HTMLElement>) => {
    if (!(event.target as HTMLElement).closest(NOT_A_HANDLE)) {
      setFrame(null);
    }
  };

  return { dock, dragging, frame, startMove, startResize };
}

/** Portals the pop-up and the minimized bar to the body, so a transformed
 * ancestor (the record page animates in) can't pin them in place. */
function Docked({ children }: { children: ReactNode }) {
  return createPortal(
    <TooltipProvider>{children}</TooltipProvider>,
    document.body
  );
}

function IconButton({
  children,
  className,
  label,
  onClick,
  ref,
}: {
  children: ReactNode;
  className?: string;
  label: string;
  onClick: () => void;
  ref?: RefObject<HTMLButtonElement | null>;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            aria-label={label}
            className={className}
            onClick={onClick}
            ref={ref}
            size="icon-sm"
            variant="ghost"
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/**
 * A recipient as a pill: the person's avatar, their name and a round remove
 * button, 24px tall inside the 40px row: the avatar and the button are 18px,
 * 3px in from each end. ComboboxChip draws a small rounded
 * rectangle with a bare X by default, so the pill, the avatar's inset and
 * the button's circle are set here; the remove button is reached through its
 * data-slot because ComboboxChip does not take a class for it. Every class
 * is written out in full so Tailwind finds it.
 */
const RECIPIENT_CHIP = [
  "h-6 gap-1.5 rounded-full border bg-muted/50 ps-0.75 font-normal text-sm",
  // Matches ComboboxChip's own selector, so this replaces its 0 end padding.
  "has-data-[slot=combobox-chip-remove]:pr-0.75",
  "[&_[data-slot=combobox-chip-remove]]:ml-0 [&_[data-slot=combobox-chip-remove]]:size-4.5 [&_[data-slot=combobox-chip-remove]]:rounded-full [&_[data-slot=combobox-chip-remove]]:bg-foreground/10 [&_[data-slot=combobox-chip-remove]]:text-muted-foreground [&_[data-slot=combobox-chip-remove]]:opacity-100",
  "[&_[data-slot=combobox-chip-remove]]:hover:bg-foreground/20 [&_[data-slot=combobox-chip-remove]]:hover:text-foreground",
].join(" ");

/**
 * A row of recipients as combobox chips. Typing suggests people; Enter picks
 * the highlighted one, or adds what's typed when nobody matches. A comma or
 * leaving the field also adds what's typed, and Backspace in an empty field
 * removes the last chip.
 */
function RecipientRow({
  inputRef,
  label,
  onChange,
  suggestions,
  trailing,
  value,
}: {
  inputRef?: RefObject<HTMLInputElement | null>;
  label: string;
  onChange: (next: string[]) => void;
  suggestions: string[];
  trailing?: ReactNode;
  value: string[];
}) {
  const [text, setText] = useState("");
  const anchor = useComboboxAnchor();
  const inputId = useId();

  // Free entry: whatever is typed joins the list, so it can be highlighted
  // and picked like a suggestion.
  const typed = text.trim();
  const known = [...new Set([...suggestions, ...value])];
  const items =
    typed && !known.some((name) => name.toLowerCase() === typed.toLowerCase())
      ? [...known, typed]
      : known;

  const commit = () => {
    const added = text
      .split(",")
      .map((part) => part.trim())
      .filter((part) => part && !value.includes(part));
    if (added.length > 0) {
      onChange([...value, ...added]);
    }
    setText("");
  };

  return (
    <div className="flex min-h-10 shrink-0 items-center gap-3 border-b px-4">
      <label className="w-14 shrink-0 text-muted-foreground" htmlFor={inputId}>
        {label}
      </label>
      <Combobox
        autoHighlight
        inputValue={text}
        items={items}
        multiple
        onInputValueChange={setText}
        onValueChange={(next) => {
          onChange(next as string[]);
          setText("");
        }}
        value={value}
      >
        <ComboboxChips
          className="min-h-10 min-w-0 flex-1 gap-1 rounded-none border-0 bg-transparent px-0 py-1.5 shadow-none focus-within:border-0 focus-within:ring-0 has-data-[slot=combobox-chip]:px-0"
          ref={anchor}
        >
          <ComboboxValue>
            {(names: string[]) => (
              <>
                {names.map((name) => (
                  <ComboboxChip className={RECIPIENT_CHIP} key={name}>
                    <GradientAvatar
                      className="size-4.5"
                      seed={name}
                      size="sm"
                    />
                    <span className="min-w-0 truncate">{name}</span>
                  </ComboboxChip>
                ))}
                <ComboboxChipsInput
                  className="h-6 min-w-12 bg-transparent"
                  id={inputId}
                  ref={inputRef}
                  onBlur={(event) => {
                    const next = event.relatedTarget as HTMLElement | null;
                    if (!next?.closest("[data-slot=combobox-content]")) {
                      commit();
                    }
                  }}
                  onKeyDown={(event) => {
                    if (event.key === ",") {
                      event.preventDefault();
                      commit();
                    }
                  }}
                />
              </>
            )}
          </ComboboxValue>
        </ComboboxChips>
        <ComboboxContent anchor={anchor} className="min-w-64" size="compact">
          <ComboboxList>
            {(name: string) => (
              <ComboboxItem key={name} value={name}>
                {known.includes(name) ? (
                  <span className="flex min-w-0 items-center gap-2">
                    <GradientAvatar seed={name} size="sm" />
                    <span className="truncate">{name}</span>
                  </span>
                ) : (
                  <span className="flex min-w-0 items-center gap-2">
                    <AddIcon aria-hidden className="size-3.5" />
                    <span className="truncate">Add “{name}”</span>
                  </span>
                )}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      {trailing}
    </div>
  );
}
