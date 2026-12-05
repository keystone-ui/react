import { Button } from "@keystoneui/react/button";
import {
  SelectionBar,
  SelectionBarButton,
  SelectionBarLink,
} from "@keystoneui/react/selection-bar";
import { Tabs, TabsList, TabsTrigger } from "@keystoneui/react/tabs";
import { Tag, TagRemove } from "@keystoneui/react/tag";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

/**
 * A press on a phone, read in a desktop browser.
 *
 * A phone never hovers, so `:active` is all a tap shows. Each control here
 * must look pressed the way it looks hovered: SelectionBar's buttons
 * flashed Button's page accent on the inverted bar, a link Button showed
 * nothing, and Tag, TagRemove and an inactive tab showed only the browser's
 * grey tap flash.
 *
 * The play presses each control with a real pointer and slides the pointer
 * off while the button is still down: the control keeps `:active` and loses
 * `:hover`, which is what a touch press gives the CSS. Touch emulation is
 * not used (see vitest.config.ts).
 */
const meta = {
  title: "Testing/Touch press",
  parameters: { layout: "padded" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** The custom browser commands registered in vitest.config.ts. */
interface PressCommands {
  pointerDown: () => Promise<void>;
  pointerMoveOffscreen: () => Promise<void>;
  pointerMoveTo: (selector: string) => Promise<void>;
  pointerUp: () => Promise<void>;
}

const frame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/** Waits for a state the pointer gives, one frame at a time. */
async function until(test: () => boolean) {
  for (let i = 0; i < 60 && !test(); i++) {
    // biome-ignore lint/performance/noAwaitInLoops: one frame at a time
    await frame();
  }
  return test();
}

/** What a press or a hover can change. */
function look(el: Element) {
  const style = getComputedStyle(el);
  return {
    background: style.backgroundColor,
    color: style.color,
    decoration: style.textDecorationLine,
  };
}

/** Waits until the element's look has stopped moving (its transition). */
async function settled(el: Element) {
  let last = "";
  let stable = 0;
  for (let i = 0; i < 120 && stable < 4; i++) {
    // biome-ignore lint/performance/noAwaitInLoops: one frame at a time
    await frame();
    const now = JSON.stringify(look(el));
    stable = now === last ? stable + 1 : 0;
    last = now;
  }
  return look(el);
}

const CONTROLS = [
  "button-link",
  "selection-bar-button",
  "selection-bar-destructive",
  "selection-bar-link",
  "tag",
  "tag-remove",
  "tab",
] as const;

export const PressShowsHover: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-6">
      <Button data-testid="button-link" variant="link">
        Go back
      </Button>
      <SelectionBar open position="inline">
        <SelectionBarLink data-testid="selection-bar-link">
          Select all
        </SelectionBarLink>
        <SelectionBarButton data-testid="selection-bar-button">
          Move
        </SelectionBarButton>
        <SelectionBarButton
          data-testid="selection-bar-destructive"
          tone="destructive"
        >
          Delete
        </SelectionBarButton>
      </SelectionBar>
      <div className="flex gap-2">
        <Tag data-testid="tag" value="design">
          Design
        </Tag>
        <Tag remove={<TagRemove data-testid="tag-remove" />} value="react">
          React
        </Tag>
      </div>
      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger data-testid="tab" value="activity">
            Activity
          </TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const commands = (globalThis as { __realCommands?: PressCommands })
      .__realCommands;
    if (!commands) {
      // Vitest always provides the commands; Storybook's own runner has none.
      const underVitest =
        (globalThis as { __vitest_browser__?: boolean }).__vitest_browser__ ===
          true ||
        Boolean((import.meta as { env?: Record<string, unknown> }).env?.VITEST);
      if (underVitest) {
        throw new Error("Real pointer commands are missing.");
      }
      return;
    }

    for (const id of CONTROLS) {
      const el = canvasElement.querySelector<HTMLElement>(
        `[data-testid="${id}"]`
      );
      // biome-ignore lint/performance/noAwaitInLoops: one control at a time
      await expect(el, id).not.toBeNull();
      const control = el as HTMLElement;

      // A tap control neither waits for a double-tap zoom nor selects its
      // label on a long press.
      await expect(getComputedStyle(control).touchAction, id).toBe(
        "manipulation"
      );

      await commands.pointerMoveOffscreen();
      await until(() => !control.matches(":hover"));
      const rest = await settled(control);

      await commands.pointerMoveTo(`[data-testid="${id}"]`);
      await expect(await until(() => control.matches(":hover")), id).toBe(true);
      const hovered = await settled(control);
      await expect(hovered, `${id} hover changes nothing`).not.toEqual(rest);

      await commands.pointerDown();
      try {
        await commands.pointerMoveOffscreen();
        await expect(
          await until(
            () => control.matches(":active") && !control.matches(":hover")
          ),
          `${id} held without hover`
        ).toBe(true);
        await expect(await settled(control), `${id} pressed`).toEqual(hovered);
      } finally {
        await commands.pointerUp();
      }
    }
  },
};
