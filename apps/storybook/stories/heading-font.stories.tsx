import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@keystoneui/react/alert-dialog";
import { Card, CardHeader, CardTitle } from "@keystoneui/react/card";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@keystoneui/react/drawer";
import { Empty, EmptyHeader, EmptyTitle } from "@keystoneui/react/empty";
import {
  Modal,
  ModalContent,
  ModalDescription,
  ModalHeader,
  ModalTitle,
} from "@keystoneui/react/modal";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";
import QuestionnaireDefault from "../../docs/demos/questionnaire/default";

/**
 * Titles and `ks-typeset` headings read `var(--font-heading, inherit)`:
 * `--font-heading` is the token shadcn presets set, and Keystone declares no
 * default for it.
 *
 * With nothing set, every title and heading keeps the font it inherits, as it
 * did before the token existed: the inline parts here sit in a `font-mono`
 * container and stay mono, and the portaled titles take their surface's font.
 * A `var(--font-sans)` fallback would break apps that set their font with
 * `font-family` alone (next/font's `className` does), so it is not used.
 *
 * An app's `:root { --font-heading: … }` switches all of them. Modal, Drawer
 * and AlertDialog render their titles in a portal on `<body>`, outside any
 * wrapper, so the token goes on the root element, where an app's stylesheet
 * puts it.
 */
const meta = {
  title: "Testing/HeadingFont",
  parameters: { layout: "fullscreen" },
  // Browser tests: out of the sidebar and the docs page, still run by Vitest
  // (they keep Storybook's default `test` tag).
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** The custom browser commands registered in vitest.config.ts. */
interface RealCommands {
  pointerMoveOffscreen: () => Promise<void>;
}

/** Vitest's browser commands; absent when Storybook itself runs the play. */
const realCommands = () =>
  (globalThis as { __realCommands?: RealCommands }).__realCommands;

const SERIF = '"Iowan Old Style", Georgia, serif';

/** Titles rendered in place, inside the `font-mono` container. */
const INLINE_SLOTS = ["card-title", "empty-title", "questionnaire-title"];
/** Titles rendered in a portal on `<body>`. */
const PORTALED_SLOTS = ["modal-title", "drawer-title", "alert-dialog-title"];
const TITLE_SLOTS = [...INLINE_SLOTS, ...PORTALED_SLOTS];

const TYPESET_HEADINGS = ["h1", "h2", "h3", "h4"];

function Titles() {
  return (
    <div
      className="flex max-w-xl flex-col gap-6 p-6 font-mono"
      data-testid="mono"
    >
      <Card>
        <CardHeader>
          <CardTitle>Card title</CardTitle>
        </CardHeader>
      </Card>
      <Empty>
        <EmptyHeader>
          <EmptyTitle>Empty title</EmptyTitle>
        </EmptyHeader>
      </Empty>
      <QuestionnaireDefault />
      <article className="ks-typeset" data-testid="typeset">
        <h1>Heading one</h1>
        <h2>Heading two</h2>
        <h3>Heading three</h3>
        <h4>Heading four</h4>
        <p>Body text keeps the container's font.</p>
      </article>
      <Modal defaultOpen modal={false}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>Modal title</ModalTitle>
            <ModalDescription>Rendered in a portal.</ModalDescription>
          </ModalHeader>
        </ModalContent>
      </Modal>
      <Drawer defaultOpen modal={false}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Drawer title</DrawerTitle>
            <DrawerDescription>Rendered in a portal.</DrawerDescription>
          </DrawerHeader>
        </DrawerContent>
      </Drawer>
      <AlertDialog defaultOpen>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Alert dialog title</AlertDialogTitle>
            <AlertDialogDescription>
              Rendered in a portal.
            </AlertDialogDescription>
          </AlertDialogHeader>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

const family = (el: Element) => getComputedStyle(el).fontFamily;

/** `{ [key]: value }` for every key, to compare a whole set at once. */
const every = (keys: string[], value: string) =>
  Object.fromEntries(keys.map((key) => [key, value]));

/** Every title part, once the portaled ones have mounted. */
async function titles() {
  await waitFor(() => {
    for (const slot of TITLE_SLOTS) {
      expect(document.querySelector(`[data-slot="${slot}"]`), slot).not.toBe(
        null
      );
    }
  });
}

/**
 * The computed family of every title part and of every typeset heading. Only
 * reads the DOM, so it is safe to call anywhere.
 */
function families(canvasElement: HTMLElement) {
  const article = canvasElement.querySelector(
    '[data-testid="typeset"]'
  ) as HTMLElement;
  return {
    titles: Object.fromEntries(
      TITLE_SLOTS.map((slot) => [
        slot,
        family(document.querySelector(`[data-slot="${slot}"]`) as Element),
      ])
    ),
    headings: Object.fromEntries(
      TYPESET_HEADINGS.map((tag) => [
        tag,
        family(article.querySelector(tag) as Element),
      ])
    ),
    text: family(article.querySelector("p") as Element),
  };
}

/**
 * With `--font-heading` unset, every title and typeset heading keeps the font
 * it inherits: the inline titles and the headings stay mono inside the mono
 * container, and each portaled title takes its surface's font.
 */
export const TitlesKeepTheInheritedFont: Story = {
  render: () => <Titles />,
  play: async ({ canvasElement }) => {
    // The shared mouse may rest over a part; a resting style is checked here.
    await realCommands()?.pointerMoveOffscreen();
    await titles();

    const body = family(document.body);
    const mono = family(
      canvasElement.querySelector('[data-testid="mono"]') as Element
    );
    // Otherwise the checks below could not tell inherit from a sans fallback.
    await expect(mono).not.toBe(body);

    // What each portaled title inherits: the family of its parent part.
    const surfaces = Object.fromEntries(
      PORTALED_SLOTS.map((slot) => [
        slot,
        family(
          document.querySelector(`[data-slot="${slot}"]`)
            ?.parentElement as Element
        ),
      ])
    );

    const unset = families(canvasElement);
    await expect(unset.titles).toEqual({
      ...every(INLINE_SLOTS, mono),
      ...surfaces,
    });
    await expect(unset.headings).toEqual(every(TYPESET_HEADINGS, mono));
  },
};

/**
 * `--font-heading` on the root switches every title, portaled or not, and the
 * typeset headings, and leaves the body text alone.
 */
export const TitlesFollowTheToken: Story = {
  render: () => <Titles />,
  play: async ({ canvasElement }) => {
    await realCommands()?.pointerMoveOffscreen();
    await titles();

    // Expected values first: nothing below touches the DOM inside a waitFor.
    const body = family(document.body);
    const unset = families(canvasElement);
    const probe = document.createElement("span");
    probe.style.fontFamily = SERIF;
    document.body.append(probe);
    const serif = family(probe);
    probe.remove();
    await expect(serif).not.toBe(body);

    const root = document.documentElement;
    root.style.setProperty("--font-heading", SERIF);
    try {
      const set = families(canvasElement);
      await expect(set.titles).toEqual(every(TITLE_SLOTS, serif));
      await expect(set.headings).toEqual(every(TYPESET_HEADINGS, serif));
      // Only headings move: the body and the article's text keep their fonts.
      await expect(family(document.body)).toBe(body);
      await expect(set.text).toBe(unset.text);
    } finally {
      root.style.removeProperty("--font-heading");
    }
  },
};
