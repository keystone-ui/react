"use client";

import {
  ArrowUp as ArrowUpIcon,
  Paperclip as PaperclipIcon,
  Square as SquareIcon,
} from "lucide-react";
import {
  type ChangeEvent,
  Children,
  type ClipboardEvent,
  type ComponentProps,
  createContext,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Attachment,
  AttachmentContent,
  AttachmentDescription,
  AttachmentFileIcon,
  AttachmentMedia,
  AttachmentRemove,
  AttachmentTitle,
  formatFileSize,
} from "./attachment";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "./input-group";
import { cn, mergeClassName } from "./utils";

/*
 * The field a person types into to message an agent: an InputGroup with
 * attachment chips above an auto-growing textarea and a toolbar below it.
 * Enter sends, Shift+Enter adds a line, and the send button turns into a
 * stop button while a reply streams.
 *
 * Adapted from shadcn/ui's AI Elements Prompt Input (MIT). shadcn ships it as
 * a recipe on Input Group; Keystone ships the parts, the keyboard and the
 * attachment state.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/**
 * Where the conversation is. `submitted`: the message went out and no reply
 * has started. `streaming`: the reply is arriving. `error`: the last request
 * failed. Only `ready` and `error` accept a new message.
 */
type PromptInputStatus = "ready" | "submitted" | "streaming" | "error";

/** What `onSubmit` receives. `text` is trimmed. */
interface PromptInputMessage {
  files: File[];
  text: string;
}

interface PromptInputContextValue {
  addFiles: (files: Iterable<File>) => void;
  busy: boolean;
  canSubmit: boolean;
  disabled: boolean;
  fileInputRef: RefObject<HTMLInputElement | null>;
  files: File[];
  maxFiles: number;
  onStop: (() => void) | undefined;
  openFileDialog: () => void;
  removeFile: (index: number) => void;
  setValue: (value: string) => void;
  status: PromptInputStatus;
  /** Sends the message, if there is one and the prompt is ready. */
  submit: () => void;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  value: string;
}

const PromptInputContext = createContext<PromptInputContextValue | null>(null);

/**
 * The prompt's state, for a custom part inside `PromptInput`: the text, the
 * files and the helpers that change them.
 */
function usePromptInput() {
  const context = useContext(PromptInputContext);
  if (!context) {
    throw new Error("usePromptInput must be used inside <PromptInput>.");
  }
  return context;
}

function useControllable<T>(
  controlled: T | undefined,
  initial: T,
  onChange: ((next: T) => void) | undefined
) {
  const [uncontrolled, setUncontrolled] = useState(initial);
  const isControlled = controlled !== undefined;
  const current = isControlled ? controlled : uncontrolled;
  const set = useCallback(
    (next: T) => {
      if (!isControlled) {
        setUncontrolled(next);
      }
      onChange?.(next);
    },
    [isControlled, onChange]
  );
  return [current, set] as const;
}

/**
 * Whether a keydown in the textarea sends the message: Enter without Shift,
 * and not the Enter that confirms an IME composition (Japanese, Chinese,
 * Korean input). Safari fires that Enter after `compositionend`, with
 * `isComposing` false but `keyCode` 229, so both are checked.
 */
function isSubmitEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
  if (event.key !== "Enter" || event.shiftKey) {
    return false;
  }
  if (event.nativeEvent.isComposing || event.keyCode === 229) {
    return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// PromptInput
// ---------------------------------------------------------------------------

interface PromptInputProps
  extends Omit<ComponentProps<"form">, "onSubmit" | "defaultValue"> {
  /** Which file types the attach button offers, as for `<input accept>`. */
  accept?: string;
  /** The parts: attachments, textarea and toolbar. */
  children: ReactNode;
  /** The starting files when uncontrolled. @default [] */
  defaultFiles?: File[];
  /** The starting text when uncontrolled. @default "" */
  defaultValue?: string;
  /**
   * Turns the whole prompt off: no typing, attaching or sending.
   * @default false
   */
  disabled?: boolean;
  /** The attached files, controlled. Pair with `onFilesChange`. */
  files?: File[];
  /**
   * The most files the prompt holds. Extra files from a pick or a paste are
   * dropped.
   * @default Infinity
   */
  maxFiles?: number;
  /** Called with the new list when a file is added or removed. */
  onFilesChange?: (files: File[]) => void;
  /**
   * Called when the person stops a reply: the stop button shows in place of
   * send while `status` is `submitted` or `streaming`.
   */
  onStop?: () => void;
  /**
   * Called with the trimmed text and the files when the person sends. The
   * prompt clears afterwards; if this returns a promise, it clears when the
   * promise resolves and keeps the message if it rejects.
   */
  onSubmit?: (message: PromptInputMessage) => void | Promise<void>;
  /** Called with the new text on every edit. */
  onValueChange?: (value: string) => void;
  /**
   * The state of the conversation. While `submitted` or `streaming`, sending
   * is blocked and the send button becomes a stop button; the textarea stays
   * editable so the next message can be drafted.
   * @default "ready"
   */
  status?: PromptInputStatus;
  /** The text, controlled. Pair with `onValueChange`. */
  value?: string;
}

function PromptInput({
  accept,
  children,
  className,
  defaultFiles,
  defaultValue = "",
  disabled = false,
  files: filesProp,
  maxFiles = Number.POSITIVE_INFINITY,
  onFilesChange,
  onStop,
  onSubmit,
  onValueChange,
  status = "ready",
  value: valueProp,
  ...props
}: PromptInputProps) {
  const [value, setValue] = useControllable(
    valueProp,
    defaultValue,
    onValueChange
  );
  const [files, setFiles] = useControllable(
    filesProp,
    defaultFiles ?? [],
    onFilesChange
  );
  const [pending, setPending] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const busy = status === "submitted" || status === "streaming" || pending;
  const hasContent = value.trim().length > 0 || files.length > 0;
  const canSubmit = !(disabled || busy) && hasContent;

  // Latest values for callbacks, so two calls in one tick (a paste, then a
  // pick) and the submit path never read a stale render.
  const latest = useRef({ canSubmit, files, onSubmit, value });
  latest.current = { canSubmit, files, onSubmit, value };

  const addFiles = useCallback(
    (incoming: Iterable<File>) => {
      const current = latest.current.files;
      const room = Math.max(0, maxFiles - current.length);
      const added = Array.from(incoming).slice(0, room);
      if (added.length > 0) {
        const next = [...current, ...added];
        latest.current.files = next;
        setFiles(next);
      }
    },
    [maxFiles, setFiles]
  );

  const removeFile = useCallback(
    (index: number) => {
      const next = latest.current.files.filter((_, i) => i !== index);
      latest.current.files = next;
      setFiles(next);
      textareaRef.current?.focus();
    },
    [setFiles]
  );

  const openFileDialog = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const clear = useCallback(() => {
    setValue("");
    setFiles([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, [setFiles, setValue]);

  const submit = useCallback(() => {
    const current = latest.current;
    if (!current.canSubmit) {
      return;
    }
    const result = current.onSubmit?.({
      text: current.value.trim(),
      files: current.files,
    });
    if (result && typeof result.then === "function") {
      setPending(true);
      result.then(
        () => {
          setPending(false);
          clear();
        },
        (error: unknown) => {
          setPending(false);
          // Keep the message so it can be sent again, and let the
          // rejection surface rather than vanish.
          throw error;
        }
      );
      return;
    }
    clear();
  }, [clear]);

  const context = useMemo<PromptInputContextValue>(
    () => ({
      addFiles,
      busy,
      canSubmit,
      disabled,
      fileInputRef,
      files,
      maxFiles,
      onStop,
      openFileDialog,
      removeFile,
      setValue,
      status,
      submit,
      textareaRef,
      value,
    }),
    [
      addFiles,
      busy,
      canSubmit,
      disabled,
      files,
      maxFiles,
      onStop,
      openFileDialog,
      removeFile,
      setValue,
      status,
      submit,
      value,
    ]
  );

  return (
    <PromptInputContext.Provider value={context}>
      <form
        className={cn("w-full", className)}
        data-slot="prompt-input"
        data-status={status}
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        {...props}
      >
        <input
          accept={accept}
          aria-hidden="true"
          className="hidden"
          disabled={disabled}
          multiple={maxFiles > 1}
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
            if (event.target.files) {
              addFiles(event.target.files);
            }
            // Clear so picking the same file again still fires `change`.
            event.target.value = "";
          }}
          ref={fileInputRef}
          tabIndex={-1}
          type="file"
        />
        <InputGroup
          className="rounded-xl"
          data-disabled={disabled ? "true" : undefined}
          data-slot="prompt-input-group"
        >
          {children}
        </InputGroup>
      </form>
    </PromptInputContext.Provider>
  );
}

// ---------------------------------------------------------------------------
// PromptInputTextarea
// ---------------------------------------------------------------------------

type PromptInputTextareaProps = Omit<
  ComponentProps<typeof InputGroupTextarea>,
  "value" | "defaultValue"
>;

/**
 * The textarea. It grows with the text up to `max-h-48` (12rem), then
 * scrolls; set another `max-h-*` in `className` to change the cap. Pasting
 * a file (a screenshot) attaches it. Named "Message" unless you pass an
 * `aria-label` or `aria-labelledby`.
 */
function PromptInputTextarea({
  className,
  onChange,
  onKeyDown,
  onPaste,
  placeholder = "Send a message",
  ref,
  ...props
}: PromptInputTextareaProps) {
  const { addFiles, disabled, setValue, submit, textareaRef, value } =
    usePromptInput();
  const label =
    props["aria-label"] ?? (props["aria-labelledby"] ? undefined : "Message");
  // A ref passed in (a Combobox rendering this textarea passes one) is set
  // beside the prompt's own, which focuses the message after a file is removed.
  const setRefs = useCallback(
    (node: HTMLTextAreaElement | null) => {
      textareaRef.current = node;
      if (typeof ref === "function") {
        return ref(node);
      }
      if (ref) {
        ref.current = node;
      }
    },
    [ref, textareaRef]
  );

  return (
    <InputGroupTextarea
      aria-label={label}
      className={cn("max-h-48 overflow-y-auto px-3 pt-3", className)}
      disabled={disabled}
      enterKeyHint="send"
      onChange={(event) => {
        onChange?.(event);
        setValue(event.target.value);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || !isSubmitEnter(event)) {
          return;
        }
        event.preventDefault();
        submit();
      }}
      onPaste={(event: ClipboardEvent<HTMLTextAreaElement>) => {
        onPaste?.(event);
        const pasted = Array.from(event.clipboardData?.files ?? []);
        if (event.defaultPrevented || pasted.length === 0) {
          return;
        }
        addFiles(pasted);
        // A pasted screenshot has no text worth inserting.
        if (!event.clipboardData.getData("text/plain")) {
          event.preventDefault();
        }
      }}
      placeholder={placeholder}
      ref={setRefs}
      rows={1}
      value={value}
      {...props}
    />
  );
}

// ---------------------------------------------------------------------------
// PromptInputAttachments
// ---------------------------------------------------------------------------

/**
 * A thumbnail of an image file, or its file icon until the thumbnail is
 * ready and whenever the browser cannot decode it (a HEIC photo in Chrome, a
 * TIFF, a PSD).
 */
function ImagePreview({ file }: { file: File }) {
  const [src, setSrc] = useState<string>();
  const [failed, setFailed] = useState<File>();
  useEffect(() => {
    if (typeof URL.createObjectURL !== "function") {
      return;
    }
    const url = URL.createObjectURL(file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return src && failed !== file ? (
    <img
      alt=""
      height={40}
      onError={() => setFailed(file)}
      src={src}
      width={40}
    />
  ) : (
    <AttachmentFileIcon file={file} />
  );
}

interface PromptInputAttachmentProps {
  file: File;
  index: number;
}

/**
 * The default chip for one attached file: an image thumbnail or a file-type
 * icon, the name, the size and a remove button.
 */
function PromptInputAttachment({ file, index }: PromptInputAttachmentProps) {
  const { disabled, removeFile } = usePromptInput();
  const isImage = file.type.startsWith("image/");
  return (
    <Attachment
      className="max-w-[min(14rem,100%)]"
      data-slot="prompt-input-attachment"
      size="sm"
    >
      <AttachmentMedia
        className="@max-[12rem]/prompt-input-attachments:hidden"
        variant={isImage ? "image" : "icon"}
      >
        {isImage ? (
          <ImagePreview file={file} />
        ) : (
          <AttachmentFileIcon file={file} />
        )}
      </AttachmentMedia>
      <AttachmentContent>
        <AttachmentTitle>{file.name}</AttachmentTitle>
        <AttachmentDescription>
          {formatFileSize(file.size)}
        </AttachmentDescription>
      </AttachmentContent>
      <AttachmentRemove
        disabled={disabled}
        name={file.name}
        onClick={() => removeFile(index)}
      />
    </Attachment>
  );
}

interface PromptInputAttachmentsProps
  extends Omit<ComponentProps<typeof InputGroupAddon>, "children"> {
  /**
   * Renders each file. Defaults to an `Attachment` chip with a thumbnail or
   * icon, the name, the size and a remove button.
   */
  children?: (file: File, index: number) => ReactNode;
}

/**
 * The attached files, above the textarea. Renders nothing with no files.
 * Past about two and a half rows of chips it scrolls, so a pile of pasted
 * files never pushes the textarea off screen, and the edge with more chips
 * past it fades.
 */
function PromptInputAttachments({
  children,
  className,
  ...props
}: PromptInputAttachmentsProps) {
  const { files } = usePromptInput();
  if (files.length === 0) {
    return null;
  }
  return (
    <InputGroupAddon
      align="block-start"
      className={cn(
        "@container/prompt-input-attachments ks-scroll-fade max-h-36 cursor-default flex-wrap gap-2 overflow-y-auto overscroll-y-contain",
        className
      )}
      data-slot="prompt-input-attachments"
      {...props}
    >
      {files.map((file, index) =>
        children ? (
          children(file, index)
        ) : (
          <PromptInputAttachment
            file={file}
            index={index}
            key={`${file.name}-${file.size}-${file.lastModified}-${index}`}
          />
        )
      )}
    </InputGroupAddon>
  );
}

// ---------------------------------------------------------------------------
// Toolbar
// ---------------------------------------------------------------------------

/**
 * The row under the textarea: tools on the start side, send on the end.
 * When they do not fit on one line the row wraps, and send stays at the end
 * of the last line.
 */
function PromptInputToolbar({
  className,
  ...props
}: ComponentProps<typeof InputGroupAddon>) {
  return (
    <InputGroupAddon
      align="block-end"
      className={cn("flex-wrap gap-1", className)}
      data-slot="prompt-input-toolbar"
      {...props}
    />
  );
}

/**
 * Groups the tool buttons at the start of the toolbar. It draws no box of
 * its own (`display: contents`): each tool wraps in the toolbar itself, so a
 * long tool gets the whole width of a line instead of the column left beside
 * send, and no tool runs under send.
 */
function PromptInputTools({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("contents", className)}
      data-slot="prompt-input-tools"
      {...props}
    />
  );
}

type PromptInputButtonProps = ComponentProps<typeof InputGroupButton>;

/**
 * Puts each run of bare text (adjacent strings and numbers) in a span that can
 * cut itself with an ellipsis, with the run as its `title`. A button cannot
 * ellipsize its own text, which sits in an anonymous flex item. Elements, and
 * runs of only whitespace, pass through untouched.
 */
function ellipsizeText(children: ReactNode): ReactNode {
  const out: ReactNode[] = [];
  let text = "";
  const flush = () => {
    const title = text.replace(/\s+/g, " ").trim();
    if (title) {
      out.push(
        <span
          className="min-w-0 truncate"
          key={`text-${out.length}`}
          title={title}
        >
          {text}
        </span>
      );
    } else if (text) {
      out.push(text);
    }
    text = "";
  };
  for (const child of Children.toArray(children)) {
    if (typeof child === "string" || typeof child === "number") {
      text += child;
    } else {
      flush();
      out.push(child);
    }
  }
  flush();
  return out;
}

/**
 * A tool in the toolbar: a ghost button on the 32px rung. Use
 * `size="icon-sm"` with an `aria-label` for an icon alone. A label too long
 * for the toolbar (a model name at 320px) is cut with an ellipsis and keeps
 * the full text as its `title`.
 */
function PromptInputButton({
  children,
  className,
  size = "sm",
  variant = "ghost",
  ...props
}: PromptInputButtonProps) {
  const { disabled } = usePromptInput();
  return (
    <InputGroupButton
      className={mergeClassName("min-w-0 max-w-full shrink", className)}
      data-slot="prompt-input-button"
      disabled={disabled}
      size={size}
      variant={variant}
      {...props}
    >
      {children == null ? children : ellipsizeText(children)}
    </InputGroupButton>
  );
}

/**
 * Opens the file picker. Named "Attach files"; turns off when the prompt
 * holds `maxFiles`.
 */
function PromptInputAttachButton({
  children,
  onClick,
  ...props
}: PromptInputButtonProps) {
  const { disabled, files, maxFiles, openFileDialog } = usePromptInput();
  return (
    <PromptInputButton
      aria-label="Attach files"
      data-slot="prompt-input-attach"
      disabled={disabled || files.length >= maxFiles}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) {
          openFileDialog();
        }
      }}
      size="icon-sm"
      {...props}
    >
      {children ?? <PaperclipIcon aria-hidden="true" />}
    </PromptInputButton>
  );
}

interface PromptInputSubmitProps
  extends Omit<PromptInputButtonProps, "children"> {
  /** The icon while ready. @default an up arrow */
  children?: ReactNode;
  /** The icon while a reply can be stopped. @default a square */
  stopIcon?: ReactNode;
}

/**
 * Sends the message, named "Send". While `status` is `submitted` or
 * `streaming` it becomes a stop button named "Stop" that calls `onStop`
 * (never a submit), or a spinner when there is no `onStop`. It is off while
 * there is nothing to send. When the tools wrap, it stays on their last line.
 */
function PromptInputSubmit({
  children,
  className,
  stopIcon,
  ...props
}: PromptInputSubmitProps) {
  const { busy, canSubmit, disabled, onStop } = usePromptInput();
  const canStop = busy && onStop !== undefined;

  if (canStop) {
    return (
      <InputGroupButton
        aria-label="Stop"
        className={mergeClassName("ms-auto self-end", className)}
        data-slot="prompt-input-submit"
        data-state="stop"
        disabled={disabled}
        size="icon-sm"
        type="button"
        variant="default"
        {...props}
        onClick={(event) => {
          props.onClick?.(event);
          if (!event.defaultPrevented) {
            onStop?.();
          }
        }}
      >
        {stopIcon ?? (
          <SquareIcon aria-hidden="true" className="size-3 fill-current" />
        )}
      </InputGroupButton>
    );
  }

  return (
    <InputGroupButton
      aria-label="Send"
      className={mergeClassName("ms-auto self-end", className)}
      data-slot="prompt-input-submit"
      data-state={busy ? "busy" : "send"}
      disabled={!(busy || canSubmit)}
      isLoading={busy}
      size="icon-sm"
      type="submit"
      variant="default"
      {...props}
    >
      {children ?? <ArrowUpIcon aria-hidden="true" />}
    </InputGroupButton>
  );
}

export type {
  PromptInputAttachmentProps,
  PromptInputAttachmentsProps,
  PromptInputButtonProps,
  PromptInputMessage,
  PromptInputProps,
  PromptInputStatus,
  PromptInputSubmitProps,
  PromptInputTextareaProps,
};
export {
  PromptInput,
  PromptInputAttachButton,
  PromptInputAttachment,
  PromptInputAttachments,
  PromptInputButton,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptInputTools,
  usePromptInput,
};
