"use client";

import { AttachmentTitle } from "@keystoneui/react/attachment";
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
import { useReducedMotion } from "@keystoneui/react/hooks";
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
  Maximize as FullScreenIcon,
  Minus as MinimizeIcon,
  PictureInPicture2 as PopUpIcon,
  ChevronUp as RestoreIcon,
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
import { createPortal, flushSync } from "react-dom";
import { GradientAvatar } from "./lead-avatar";
import { firstName } from "./lead-format";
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

/** "Run the product demo" reads as "run the product demo" mid-sentence. */
const midSentence = (text: string) =>
  text.charAt(0).toLowerCase() + text.slice(1);

/**
 * The canned draft "Draft with AI" writes: a greeting, the lead's next step
 * as the ask, and a sign-off from you. Swap it for a call to your model.
 */
export function draftEmail(lead: Lead) {
  const first = firstName(lead.contact.name);
  return [
    first ? `Hi ${first},` : "Hi,",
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
  // The drawer and full screen slide and fade out, as Keystone's Drawer and
  // Modal do, before the composer goes: closing first asks them to leave,
  // and their exit animation ending calls onClose.
  const [leaving, setLeaving] = useState(false);
  const animated = mode === "drawer" || mode === "full";
  // The docked pop-up and the minimized bar leave the same way, with a short
  // fade and drop that ends in onClose (see DOCKED_MOTION); under reduced
  // motion they only fade. Escape is repeated too often to wait on motion,
  // so it closes them at once.
  const close = () => setLeaving(true);
  const closeByKey = animated ? close : onClose;
  const reducedMotion = useReducedMotion();
  const { dockedClass, dockedStyle, onDockedExit } = useDockedExit(
    leaving,
    animated,
    onClose,
    reducedMotion
  );
  const [minimized, setMinimized] = useState(false);
  const [to, setTo] = useState<string[]>([lead.contact.name]);
  const [cc, setCc] = useState<string[]>([]);
  const [bcc, setBcc] = useState<string[]>([]);
  const [showCopies, setShowCopies] = useState(false);
  // The demo opens on a ready follow-up, so Send is live straight away;
  // clear the subject and the body and it disables again.
  const [subject, setSubject] = useState(() =>
    EMAIL_TEMPLATES[0].subject(lead)
  );
  const [body, setBody] = useState(() => EMAIL_TEMPLATES[0].body(lead));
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
  const escapeState = useRef({ close: closeByKey, menuOpen, templatesOpen });
  escapeState.current = { close: closeByKey, menuOpen, templatesOpen };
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
      state.close();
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
      <h2 className="me-auto min-w-0 truncate font-medium text-sm">
        {subject.trim() || "New email"}
      </h2>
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
      <IconButton label="Close" onClick={close}>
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
              {/* Cut in the middle, so the extension stays in view and two
                  long names that differ at the end still read as two; the
                  full name is its title. */}
              <AttachmentTitle className="font-normal">{file}</AttachmentTitle>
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
        <IconButton className="ms-auto" label="Discard draft" onClick={close}>
          <DiscardIcon />
        </IconButton>
      </div>
    </div>
  );

  if (minimized) {
    const restore = () => setMinimized(false);
    // Its corner gap grows to clear the home indicator and a landscape notch
    // (the insets need `viewport-fit=cover`).
    return (
      <Docked>
        <div
          aria-label="New email"
          className={cn(
            "fixed end-[max(1rem,env(safe-area-inset-left),env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] z-(--z-drawer,40) flex h-12 w-80 max-w-[calc(100vw-2rem)] items-center gap-1 rounded-xl border bg-popover ps-3 pe-2 text-popover-foreground shadow-lg",
            dockedClass
          )}
          onTransitionEnd={onDockedExit}
          ref={escapeRef}
          role="dialog"
          style={dockedStyle}
        >
          <SendIcon
            aria-hidden
            className="size-4 shrink-0 text-muted-foreground"
          />
          <button
            className="me-auto min-w-0 flex-1 cursor-pointer truncate rounded-md px-2 py-1.5 text-start font-medium text-sm focus-visible:outline-2 focus-visible:outline-ring/50"
            onClick={restore}
            type="button"
          >
            {subject.trim() || "New email"}
          </button>
          <IconButton label="Restore" onClick={restore} ref={expandRef}>
            <RestoreIcon />
          </IconButton>
          <IconButton label="Close" onClick={close}>
            <CloseIcon />
          </IconButton>
        </div>
      </Docked>
    );
  }

  if (mode === "drawer") {
    return (
      <ComposerDrawer
        initialFocus={subjectRef}
        leaving={leaving}
        onClose={onClose}
        onLeave={() => setLeaving(true)}
      >
        <TooltipProvider>{content}</TooltipProvider>
      </ComposerDrawer>
    );
  }

  if (mode === "full") {
    // Full screen is the Modal's full size, as Gmail does it: a large window
    // with an even margin over the dimmed page, so you can see you are still
    // in the lead. 1rem round it on a phone, 2rem from sm up.
    return (
      <ComposerFull
        leaving={leaving}
        onClose={onClose}
        onLeave={() => setLeaving(true)}
      >
        <ModalContent
          aria-label="New email"
          className="flex h-[calc(100dvh-2rem)] max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:h-[calc(100dvh-4rem)] sm:max-h-[calc(100dvh-4rem)] sm:max-w-[calc(100vw-4rem)]"
          finalFocus={false}
          initialFocus={subjectRef}
          scrollBehavior="inside"
          showCloseButton={false}
          size="full"
        >
          <TooltipProvider>{content}</TooltipProvider>
        </ModalContent>
      </ComposerFull>
    );
  }

  // The pop-up: docked to the bottom corner, non-modal, the page usable
  // beside it. Full width along the bottom edge on a phone, its actions
  // lifted clear of the home indicator. Docked, it keeps its corner gap
  // clear of the home indicator and a landscape notch too (the insets need
  // `viewport-fit=cover`). Once dragged or resized it sits at its own frame
  // instead.
  return (
    <Docked>
      <div
        aria-label="New email"
        className={cn(
          "fixed z-(--z-drawer,40) flex flex-col border bg-popover text-popover-foreground shadow-lg",
          dockedClass,
          frame
            ? "rounded-xl"
            : "inset-x-0 bottom-0 h-[min(600px,calc(100dvh-4rem))] rounded-t-xl pb-[env(safe-area-inset-bottom)] sm:inset-x-auto sm:end-[max(1rem,env(safe-area-inset-left),env(safe-area-inset-right))] sm:bottom-[max(1rem,env(safe-area-inset-bottom))] sm:w-[560px] sm:max-w-[calc(100vw-2rem)] sm:rounded-xl sm:pb-0",
          dragging && "select-none"
        )}
        onTransitionEnd={onDockedExit}
        ref={frameRef}
        role="dialog"
        style={{ ...frame, ...dockedStyle }}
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

/**
 * Ends a docked shell's exit: onClose once its own fade has finished, or,
 * if no transitionend comes (a background tab, or styles that drop the
 * transition), once the exit's own time has passed with a margin. Returns
 * the shells' classes, their reduced-motion style and their onTransitionEnd.
 */
function useDockedExit(
  leaving: boolean,
  animated: boolean,
  onClose: () => void,
  reducedMotion: boolean
) {
  // The drawer and full screen run their own exit; this is for the rest.
  const docked = leaving && !animated;
  useEffect(() => {
    if (!docked) {
      return;
    }
    // The exit is two thirds of --duration-base (DOCKED_GONE), 120ms at the
    // default token, or under reduced motion four fifths of --duration-fade
    // (DOCKED_FADE), 100ms; the timer fires 100ms after either.
    const root = getComputedStyle(document.documentElement);
    const exit = reducedMotion
      ? toMs(root.getPropertyValue("--duration-fade"), 125) * 0.8
      : (toMs(root.getPropertyValue("--duration-base"), 180) * 2) / 3;
    const timer = setTimeout(onClose, exit + EXIT_MARGIN_MS);
    return () => clearTimeout(timer);
  }, [docked, onClose, reducedMotion]);
  let dockedStyle: React.CSSProperties | undefined;
  if (reducedMotion) {
    dockedStyle = docked ? DOCKED_FADE_OUT : DOCKED_FADE;
  }
  return {
    dockedClass: cn(DOCKED_MOTION, docked && DOCKED_GONE),
    dockedStyle,
    onDockedExit: (event: React.TransitionEvent<HTMLElement>) => {
      if (docked && event.target === event.currentTarget) {
        onClose();
      }
    },
  };
}

/**
 * The docked pop-up and minimized bar rise 8px into place as they mount
 * (`@starting-style`) and drop back as they leave. `translate`, not
 * `transform`: dragging the pop-up writes `transform`, and the two compose.
 * The exit takes two thirds of the entrance, 120ms at the default token, as
 * Keystone's popups do: a dismissal should get out of the way.
 */
const DOCKED_MOTION =
  "transition-[opacity,translate] duration-(--duration-base) ease-(--ease-ks-out) motion-safe:starting:translate-y-2 starting:opacity-0";
const DOCKED_GONE =
  "pointer-events-none motion-safe:translate-y-2 opacity-0 duration-[calc(var(--duration-base)*2/3)]";

/**
 * Under reduced motion the shells fade in place over `--duration-fade` and
 * out at four fifths of it, as Keystone's own popups and dialogs do. The
 * stylesheet's reduced-motion rule zeroes every transition it can reach, so
 * the fade is an inline style, the one thing that outranks that rule.
 */
const DOCKED_FADE: React.CSSProperties = {
  transition: "opacity var(--duration-fade) var(--ease-ks-out)",
};
const DOCKED_FADE_OUT: React.CSSProperties = {
  transition: "opacity calc(var(--duration-fade) * 0.8) var(--ease-ks-out)",
};

/** How long past its own time the docked exit's fallback timer waits. */
const EXIT_MARGIN_MS = 100;

/** A CSS time token in ms. Browsers report "180ms" as ".18s". */
function toMs(value: string, fallback: number) {
  const number = Number.parseFloat(value);
  if (Number.isNaN(number)) {
    return fallback;
  }
  return value.trim().endsWith("ms") ? number : number * 1000;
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

  /**
   * Follows one pointer from press to release, passing on the distance.
   * While the pointer moves, the pop-up is moved on the element itself, not
   * through state: a re-render per frame would redraw the whole composer. A
   * move is a transform, which skips layout; a resize has to change the size.
   * The frame goes into state once, on release. Only the first finger down
   * drags: a second one landing on the pop-up neither starts another drag
   * nor moves this one.
   */
  const follow = (
    event: React.PointerEvent<HTMLElement>,
    next: (start: Frame, dx: number, dy: number) => Frame,
    kind: "move" | "resize"
  ) => {
    const box = ref.current?.getBoundingClientRect();
    if (
      event.button !== 0 ||
      !event.isPrimary ||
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
    const element = ref.current;
    let last = start;
    // A press that never moves leaves a docked pop-up docked.
    let moving = false;
    const onMove = (move: PointerEvent) => {
      if (move.pointerId !== pointerId) {
        return;
      }
      if (!moving) {
        moving = true;
        // The first move takes the pop-up out of its docked corner: give it
        // its frame now, so the moves below start from a fixed left and top.
        flushSync(() => setFrame(start));
      }
      last = next(start, move.clientX - clientX, move.clientY - clientY);
      if (!element) {
        return;
      }
      if (kind === "move") {
        element.style.transform = `translate(${last.left - start.left}px, ${last.top - start.top}px)`;
      } else {
        element.style.left = `${last.left}px`;
        element.style.top = `${last.top}px`;
        element.style.width = `${last.width}px`;
        element.style.height = `${last.height}px`;
      }
    };
    const onEnd = (end: PointerEvent) => {
      if (end.pointerId !== pointerId) {
        return;
      }
      target.removeEventListener("pointermove", onMove);
      target.removeEventListener("pointerup", onEnd);
      target.removeEventListener("pointercancel", onEnd);
      if (!moving) {
        setDragging(false);
        return;
      }
      // Commit the frame and drop the transform in the same paint, so the
      // pop-up doesn't jump back for a frame.
      flushSync(() => {
        setFrame(last);
        setDragging(false);
      });
      if (element) {
        element.style.transform = "";
      }
    };
    target.addEventListener("pointermove", onMove);
    target.addEventListener("pointerup", onEnd);
    target.addEventListener("pointercancel", onEnd);
  };

  /**
   * Whether a press belongs to the header itself. React passes events up
   * from portaled children too, so a click in the header's Open as menu
   * would otherwise start a drag and swallow the click.
   */
  const isHeaderPress = (event: React.SyntheticEvent<HTMLElement>) => {
    const target = event.target as Node;
    return (
      event.currentTarget.contains(target) &&
      !(target instanceof Element && target.closest(NOT_A_HANDLE))
    );
  };

  const startMove = (event: React.PointerEvent<HTMLElement>) => {
    if (!isHeaderPress(event)) {
      return;
    }
    follow(
      event,
      (start, dx, dy) => ({
        ...start,
        left: within(
          start.left + dx,
          GAP,
          window.innerWidth - GAP - start.width
        ),
        top: within(
          start.top + dy,
          GAP,
          window.innerHeight - GAP - start.height
        ),
      }),
      "move"
    );
  };

  const startResize =
    (edge: Edge) => (event: React.PointerEvent<HTMLElement>) => {
      event.stopPropagation();
      follow(
        event,
        (start, dx, dy) => resizeFrame(start, edge, dx, dy),
        "resize"
      );
    };

  const dock = (event: React.MouseEvent<HTMLElement>) => {
    if (isHeaderPress(event)) {
      setFrame(null);
    }
  };

  return { dock, dragging, frame, startMove, startResize };
}

const DRAWER_WIDTH = 640;
const DRAWER_MIN_WIDTH = 480;
/** The record page keeps at least this much showing beside the drawer. */
const DRAWER_PAGE_MIN = 120;
const DRAWER_KEY_STEP = 24;

/**
 * The drawer: Keystone's side Drawer, non-modal (`modal={false}`, no
 * overlay, `disablePointerDismissal`), so the lead stays readable and usable
 * beside the draft and clicking it does not close the draft. Its inline-start
 * edge resizes it: drag it, nudge it with the arrow keys, or double-click it
 * to go back to 640px. On a phone it takes the full width.
 */
/**
 * Open from the first frame after mounting, so Keystone's Drawer and Modal
 * see the change from closed and play their entrance. Mounted already open,
 * they have nothing to animate from and simply appear.
 */
function useEntered() {
  const [entered, setEntered] = useState(false);
  useEffect(() => setEntered(true), []);
  return entered;
}

interface LeaveProps {
  /** The composer has asked to close: play the exit. */
  leaving: boolean;
  /** Called once the exit animation has finished. */
  onClose: () => void;
  /** Escape, a swipe or an outside dismissal asks to close. */
  onLeave: () => void;
}

/** Full screen: Keystone's Modal at its full size. */
function ComposerFull({
  children,
  leaving,
  onClose,
  onLeave,
}: LeaveProps & { children: ReactNode }) {
  const entered = useEntered();
  return (
    <Modal
      onOpenChange={(open) => !open && onLeave()}
      onOpenChangeComplete={(open) => !open && onClose()}
      open={entered && !leaving}
    >
      {children}
    </Modal>
  );
}

function ComposerDrawer({
  children,
  initialFocus,
  leaving,
  onClose,
  onLeave,
}: LeaveProps & {
  children: ReactNode;
  initialFocus: RefObject<HTMLInputElement | null>;
}) {
  const entered = useEntered();
  const [width, setWidth] = useState(DRAWER_WIDTH);
  const [resizing, setResizing] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const fit = (next: number) => {
    const room = window.innerWidth - DRAWER_PAGE_MIN;
    return Math.round(
      within(next, DRAWER_MIN_WIDTH, Math.max(DRAWER_MIN_WIDTH, room))
    );
  };
  const isRtl = (el: Element) => getComputedStyle(el).direction === "rtl";

  // Only the first finger down resizes; a second one on the handle is ignored.
  const startResize = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !event.isPrimary) {
      return;
    }
    event.preventDefault();
    const handle = event.currentTarget;
    const { pointerId } = event;
    const startX = event.clientX;
    const startWidth = panelRef.current?.offsetWidth ?? width;
    // The handle is on the inline-start edge, so moving towards the page
    // widens the drawer: left in LTR, right in RTL.
    const sign = isRtl(handle) ? 1 : -1;
    try {
      handle.setPointerCapture(pointerId);
    } catch {
      // A pointer that is already gone ends the drag at its release.
    }
    setResizing(true);
    // The width goes on the panel itself while the pointer moves, and into
    // state once on release: a re-render per frame would redraw the composer.
    const panel = panelRef.current;
    let last = startWidth;
    const onMove = (move: PointerEvent) => {
      if (move.pointerId !== pointerId) {
        return;
      }
      last = fit(startWidth + sign * (move.clientX - startX));
      if (panel) {
        panel.style.width = `${last}px`;
      }
      handle.setAttribute("aria-valuenow", String(last));
    };
    const onEnd = (end: PointerEvent) => {
      if (end.pointerId !== pointerId) {
        return;
      }
      handle.removeEventListener("pointermove", onMove);
      handle.removeEventListener("pointerup", onEnd);
      handle.removeEventListener("pointercancel", onEnd);
      setWidth(last);
      setResizing(false);
    };
    handle.addEventListener("pointermove", onMove);
    handle.addEventListener("pointerup", onEnd);
    handle.addEventListener("pointercancel", onEnd);
  };

  const onResizeKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
      return;
    }
    event.preventDefault();
    const towardsPage =
      (event.key === "ArrowLeft") !== isRtl(event.currentTarget);
    setWidth((current) =>
      fit(current + (towardsPage ? DRAWER_KEY_STEP : -DRAWER_KEY_STEP))
    );
  };

  return (
    <Drawer
      disablePointerDismissal
      modal={false}
      onOpenChange={(open) => !open && onLeave()}
      onOpenChangeComplete={(open) => !open && onClose()}
      open={entered && !leaving}
      swipeDirection="right"
    >
      <DrawerContent
        aria-label="New email"
        className={cn(
          "data-[swipe-direction=right]:max-w-full data-[swipe-direction=right]:sm:max-w-none",
          resizing && "select-none"
        )}
        finalFocus={false}
        initialFocus={initialFocus}
        overlayClassName="hidden"
        ref={panelRef}
        style={{ width }}
      >
        <DrawerResizeHandle
          onDoubleClick={() => setWidth(fit(DRAWER_WIDTH))}
          onKeyDown={onResizeKey}
          onPointerDown={startResize}
          resizing={resizing}
          width={width}
        />
        {children}
      </DrawerContent>
    </Drawer>
  );
}

/** The drawer's inline-start edge, as a focusable separator. */
function DrawerResizeHandle({
  onDoubleClick,
  onKeyDown,
  onPointerDown,
  resizing,
  width,
}: {
  onDoubleClick: () => void;
  onKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => void;
  onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => void;
  resizing: boolean;
  width: number;
}) {
  return (
    <>
      {/* biome-ignore lint/a11y/useSemanticElements: a focusable, resizable separator, which an hr cannot be */}
      <div
        aria-label="Resize email drawer"
        aria-orientation="vertical"
        aria-valuemin={DRAWER_MIN_WIDTH}
        aria-valuenow={width}
        className="group/resize absolute inset-y-0 -start-1 z-10 hidden w-2 cursor-col-resize touch-none justify-center outline-none sm:flex"
        onDoubleClick={onDoubleClick}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        role="separator"
        tabIndex={0}
      >
        {/* The sidebar rail's line: 2px in the border colour on hover and
            while dragging, so the edge being moved shows without shouting.
            Keyboard focus alone takes the ring colour. */}
        <span
          className={cn(
            "h-full w-0.5 transition-colors duration-(--duration-fast) ease-(--ease-ks-out)",
            resizing
              ? "bg-border"
              : "bg-transparent group-hover/resize:bg-border group-focus-visible/resize:bg-ring"
          )}
        />
      </div>
    </>
  );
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
 * A recipient: ComboboxChip's pill (it pads for the avatar itself) with a
 * hairline border and body-size text, so a name reads like the
 * subject beside it. The remove button keeps its fill before hover, so the X
 * is easy to find in a row of names.
 */
const RECIPIENT_CHIP = "gap-1.5 border bg-muted/50 font-normal text-sm";
const RECIPIENT_REMOVE =
  "bg-foreground/10 text-muted-foreground hover:bg-foreground/20 hover:text-foreground active:bg-foreground/20 active:text-foreground dark:active:bg-foreground/20 dark:hover:bg-foreground/20";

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
                  <ComboboxChip
                    className={RECIPIENT_CHIP}
                    key={name}
                    removeClassName={RECIPIENT_REMOVE}
                  >
                    <GradientAvatar seed={name} size="xs" />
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
        <ComboboxContent anchor={anchor} className="min-w-64">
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
