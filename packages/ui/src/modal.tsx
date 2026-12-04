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
const modalContentVariants = cva(
  "fixed top-[50%] left-[50%] z-[var(--z-modal,50)] grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-lg bg-popover p-6 text-popover-foreground shadow-lg outline-none ring-1 ring-popup-ring [--ks-table-surface:var(--popover)]",
  {
    variants: {
      size: {
        sm: "sm:max-w-sm",
        default: "sm:max-w-lg",
        lg: "sm:max-w-2xl",
        xl: "sm:max-w-4xl",
        full: "sm:max-w-[calc(100vw-2rem)]",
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
      className="absolute top-4 right-4"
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
          scrollBehavior === "outside" &&
            "relative top-auto left-auto translate-x-0 translate-y-0",
          // Inside mode has no scroll wrapper, so the popup itself must stop at
          // the visible viewport (dvh tracks the mobile URL bar) and scroll.
          scrollBehavior === "inside" &&
            "max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain"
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
        <div
          className="fixed inset-0 z-[var(--z-modal,50)] overflow-y-auto"
          data-slot="modal-scroll-wrapper"
        >
          <div className="flex min-h-full items-center justify-center p-4">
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
        "font-(family-name:--font-heading,var(--font-sans)) font-semibold text-lg leading-none",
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
      className={mergeClassName("text-muted-foreground text-sm", className)}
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
