import { expect, userEvent, waitFor } from "storybook/test";

/**
 * Opening and closing portaled popups in worst-case plays. A popup lands in
 * `document.body`, outside the measured frame, so the play finds it by its
 * `data-slot` and measures it with a call of its own.
 */

/** The open popup with `data-slot="<slot>"`, once it is on screen. */
export async function popupBySlot(slot: string): Promise<HTMLElement> {
  let popup: HTMLElement | null = null;
  await waitFor(
    async () => {
      popup = document.querySelector<HTMLElement>(
        `[data-slot="${slot}"]:not([data-closed])`
      );
      await expect(popup).toBeVisible();
    },
    { timeout: 5000 }
  );
  // Let the open transition finish, so boxes are measured at full size.
  await waitFor(
    async () => {
      const running = (popup as HTMLElement)
        .getAnimations({ subtree: true })
        .filter((animation) => animation.playState === "running");
      await expect(running).toHaveLength(0);
    },
    { timeout: 5000 }
  );
  return popup as unknown as HTMLElement;
}

/** Clicks `trigger` and resolves with the popup it opens. */
export async function openPopup(
  trigger: HTMLElement,
  slot: string
): Promise<HTMLElement> {
  await userEvent.click(trigger);
  return popupBySlot(slot);
}

/** Closes whatever popup has focus, and waits until none with `slot` is left. */
export async function closePopup(slot: string): Promise<void> {
  await userEvent.keyboard("{Escape}");
  await waitFor(
    async () => {
      await expect(
        document.querySelector(`[data-slot="${slot}"]:not([data-closed])`)
      ).toBe(null);
    },
    { timeout: 5000 }
  );
}
