"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { cva, type VariantProps } from "class-variance-authority";
import { X as XIcon } from "lucide-react";
import { type ComponentProps, useRef } from "react";
import { Button } from "./button";
import { useStrings } from "./strings";
import { cn, mergeClassName } from "./utils";

// =============================================================================
// Modal (Root)
// =============================================================================
function Modal({ ...props }: DialogPrimitive.Root.Props) {
  return <DialogPrimitive.Root data-slot="modal" {...props} />;
}

// =============================================================================
// ModalTrigger
// =============================================================================
export interface ModalTriggerProps extends DialogPrimitive.Trigger.Props {}

function ModalTrigger({ className, ...props }: ModalTriggerProps) {
  return (
    <DialogPrimitive.Trigger
      className={className}
      data-slot="modal-trigger"
      {...props}
    />
  );
}

// =============================================================================
// ModalPortal
// =============================================================================
export interface ModalPortalProps extends DialogPrimitive.Portal.Props {}

function ModalPortal({ ...props }: ModalPortalProps) {
  return <DialogPrimitive.Portal data-slot="modal-portal" {...props} />;
}

// =============================================================================
// ModalClose
// =============================================================================
export interface ModalCloseProps extends DialogPrimitive.Close.Props {}

function ModalClose({ className, ...props }: ModalCloseProps) {
  return (
    <DialogPrimitive.Close
      className={className}
      data-slot="modal-close"
      {...props}
    />
  );
}

// =============================================================================
// ModalOverlay
// =============================================================================
export interface ModalOverlayProps extends DialogPrimitive.Backdrop.Props {}

function ModalOverlay({ className, ...props }: ModalOverlayProps) {
  return (
    <DialogPrimitive.Backdrop
      className={mergeClassName(
        "fixed inset-0 z-[var(--z-modal,50)] bg-black/50",
        className
      )}
      data-slot="modal-overlay"
      {...props}
    />
  );
}

// =============================================================================
// ModalContent Variants
// =============================================================================
// `grid-cols-1` is one minmax(0,1fr) track: no child (an unbreakable title, a
// wide table) can widen the popup past its max-width. The 1rem margin from
// the viewport's edges grows to the device's safe area (a phone's notch in
// landscape) when that is larger; it is 0 unless the page sets
// `viewport-fit=cover`.
const modalContentVariants = cva(
  "group/modal-content fixed top-[50%] left-[50%] z-[var(--z-modal,50)] grid w-full max-w-[calc(100%-2*max(1rem,env(safe-area-inset-left),env(safe-area-inset-right)))] translate-x-[-50%] translate-y-[-50%] grid-cols-1 gap-4 rounded-lg bg-popover p-6 text-popover-foreground shadow-lg outline-none ring-1 ring-popup-ring [--ks-table-surface:var(--popover)]",
  {
    variants: {
      size: {
        sm: "sm:max-w-sm",
        default: "sm:max-w-lg",
        lg: "sm:max-w-2xl",
        xl: "sm:max-w-4xl",
        full: "sm:max-w-[calc(100vw-2*max(1rem,env(safe-area-inset-left),env(safe-area-inset-right)))]",
      },
    },
    defaultVariants: {
      size: "default",
    },
  }
);

type ModalContentVariantsProps = VariantProps<typeof modalContentVariants>;

// =============================================================================
// ModalContent
// =============================================================================
export interface ModalContentProps
  extends DialogPrimitive.Popup.Props,
    ModalContentVariantsProps {
  /**
   * Classes for the overlay (backdrop) this part renders behind itself,
   * merged over its defaults so yours win: `bg-black/20` lightens it,
   * `hidden` removes it.
   *
   * Hiding the backdrop is visual only. By default, the page behind is inert
   * and scroll-locked. On the root, `modal={false}` turns off the focus trap
   * and document scroll lock. `modal="trap-focus"` releases the scroll lock
   * and keeps keyboard focus inside. For clicks to reach the page behind a
   * hidden backdrop, also use `scrollBehavior="inside"`.
   */
  overlayClassName?: string;
  /**
   * Where scrolling happens when content exceeds the viewport.
   * - `"outside"` — the entire viewport scrolls, modal grows to fit (default)
   * - `"inside"` — content scrolls within the modal
   * @default "outside"
   */
  scrollBehavior?: "inside" | "outside";
  /**
   * Whether to show the close button in the top-right corner.
   * @default true
   */
  showCloseButton?: boolean;
}

function ModalContent({
  className,
  children,
  size = "default",
  showCloseButton = true,
  scrollBehavior = "outside",
  overlayClassName,
  ...props
}: ModalContentProps) {
  // When scrolling outside, focus the popup container itself on open
  // instead of the first tabbable element. Without this, Base UI focuses
  // the first button (often at the bottom of long content), and the browser
  // auto-scrolls the overflow wrapper to reveal it — jumping to the bottom.
  const popupRef = useRef<HTMLDivElement>(null);
  const s = useStrings("modal");

  const closeButton = showCloseButton && (
    <DialogPrimitive.Close
      className="absolute end-4 top-4"
      data-slot="modal-close"
      render={<Button size="icon-xs" variant="ghost" />}
    >
      <XIcon />
      <span className="sr-only">{s.close}</span>
    </DialogPrimitive.Close>
  );

  const popup = (
    <DialogPrimitive.Popup
      className={mergeClassName(
        cn(
          modalContentVariants({ size }),
          // The scroll wrapper's padding already keeps the popup 1rem (or the
          // safe area) from the viewport's edges; its own max-width margin on
          // top would double that on a phone.
          scrollBehavior === "outside" &&
            "relative top-auto left-auto max-w-full translate-x-0 translate-y-0",
          // Inside mode has no scroll wrapper, so the popup itself must stop at
          // the visible viewport (dvh tracks the mobile URL bar) and scroll.
          // It stays centred, so both ends keep the larger of the top and
          // bottom safe areas (the status bar, the home indicator).
          scrollBehavior === "inside" &&
            "max-h-[calc(100dvh-2*max(1rem,env(safe-area-inset-top),env(safe-area-inset-bottom)))] overflow-y-auto overscroll-contain"
        ),
        className
      )}
      data-slot="modal-content"
      ref={popupRef}
      {...(scrollBehavior === "outside" && { initialFocus: popupRef })}
      {...props}
    >
      {children}
      {closeButton}
    </DialogPrimitive.Popup>
  );

  if (scrollBehavior === "outside") {
    return (
      <ModalPortal>
        <ModalOverlay className={overlayClassName} />
        {/* `overscroll-y-contain`: on a phone, a flick past either end of a
            tall modal stops here instead of bouncing the page behind it. */}
        <div
          className="fixed inset-0 z-[var(--z-modal,50)] overflow-y-auto overscroll-y-contain"
          data-slot="modal-scroll-wrapper"
        >
          {/* 1rem from each edge, or the safe area when larger: a tall modal
              scrolled to its top keeps its title and close button clear of
              the status bar, and its end clear of the home indicator. */}
          <div className="flex min-h-full items-center justify-center pt-[max(1rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))]">
            {popup}
          </div>
        </div>
      </ModalPortal>
    );
  }

  return (
    <ModalPortal>
      <ModalOverlay className={overlayClassName} />
      {popup}
    </ModalPortal>
  );
}

// =============================================================================
// ModalHeader
// =============================================================================
export interface ModalHeaderProps extends ComponentProps<"div"> {}

function ModalHeader({ className, ...props }: ModalHeaderProps) {
  return (
    <div
      className={cn("flex flex-col gap-2 text-center sm:text-left", className)}
      data-slot="modal-header"
      {...props}
    />
  );
}

// =============================================================================
// ModalFooter
// =============================================================================
export interface ModalFooterProps extends ComponentProps<"div"> {
  /**
   * Whether to show a "Close" outline button at the start of the footer, ahead
   * of the primary action.
   * @default false
   */
  showCloseButton?: boolean;
}

function ModalFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: ModalFooterProps) {
  const s = useStrings("modal");
  return (
    <div
      className={cn(
        "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
        className
      )}
      data-slot="modal-footer"
      {...props}
    >
      {showCloseButton && (
        <DialogPrimitive.Close render={<Button variant="outline" />}>
          {s.footerClose}
        </DialogPrimitive.Close>
      )}
      {children}
    </div>
  );
}

// =============================================================================
// ModalTitle
// =============================================================================
export interface ModalTitleProps extends DialogPrimitive.Title.Props {}

function ModalTitle({ className, ...props }: ModalTitleProps) {
  return (
    <DialogPrimitive.Title
      className={mergeClassName(
        cn(
          "wrap-anywhere font-(family-name:--font-heading,inherit) font-semibold text-lg leading-snug",
          // Clear of the corner close button (24px, 16px in from the edge,
          // so 16px into the content box): 24px at the end, and at the start
          // too while the header is centred (below `sm`), so it stays
          // centred over the description.
          "group-has-[>[data-slot=modal-close]]/modal-content:px-6 sm:group-has-[>[data-slot=modal-close]]/modal-content:ps-0"
        ),
        className
      )}
      data-slot="modal-title"
      {...props}
    />
  );
}

// =============================================================================
// ModalDescription
// =============================================================================
export interface ModalDescriptionProps
  extends DialogPrimitive.Description.Props {}

function ModalDescription({ className, ...props }: ModalDescriptionProps) {
  return (
    <DialogPrimitive.Description
      className={mergeClassName(
        "wrap-anywhere text-muted-foreground text-sm",
        className
      )}
      data-slot="modal-description"
      {...props}
    />
  );
}

export type { ModalContentVariantsProps };
// =============================================================================
// Exports
// =============================================================================
export {
  Modal,
  ModalClose,
  ModalContent,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  ModalPortal,
  ModalTitle,
  ModalTrigger,
  modalContentVariants,
};
