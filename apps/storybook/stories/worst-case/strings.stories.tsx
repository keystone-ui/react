import { Button } from "@keystoneui/react/button";
import {
  Modal,
  ModalContent,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from "@keystoneui/react/modal";
import { StringsProvider } from "@keystoneui/react/strings";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { animationsFinished, atViewport } from "./geometry";

/**
 * A quick check: `strings.tsx` holds Modal's two strings, both "Close", and
 * no counted strings, so there is no plural to get wrong. The worst case is
 * a long translation of the visible one, the footer's close button, on a
 * 320px phone.
 */
const meta = {
  title: "Testing/Worst case/Strings",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const GERMAN = {
  modal: { close: "Dialog schließen", footerClose: "Schließen" },
} as const;

export const WorstCase: Story = {
  render: () => (
    <StringsProvider strings={GERMAN}>
      <Modal defaultOpen>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>Änderungen verwerfen?</ModalTitle>
            <ModalDescription>
              Nicht gespeicherte Änderungen gehen verloren.
            </ModalDescription>
          </ModalHeader>
          <ModalFooter showCloseButton>
            <Button variant="destructive">Verwerfen</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </StringsProvider>
  ),
  play: async () => {
    await atViewport(320, 640, async () => {
      const content = await waitFor(() => {
        const el = document.querySelector<HTMLElement>(
          '[data-slot="modal-content"]'
        );
        expect(el).not.toBeNull();
        return el as HTMLElement;
      });
      await animationsFinished(content);
      await layoutSettled();
      expectNoOverflow(content);
      const close = content.querySelector(
        ':scope > [data-slot="modal-close"]'
      ) as HTMLElement;
      await expect(close.textContent).toBe("Dialog schließen");
      await expect(
        content.querySelector('[data-slot="modal-footer"]')?.textContent
      ).toContain("Schließen");
    });
  },
};
