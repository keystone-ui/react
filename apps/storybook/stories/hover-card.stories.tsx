import { HoverCard } from "@keystoneui/react/hover-card";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor, within } from "storybook/test";
import HoverCardDefault from "../../docs/demos/hover-card/default";
import HoverCardDelay from "../../docs/demos/hover-card/delay";
import HoverCardLinkPreview from "../../docs/demos/hover-card/link-preview";

const meta = {
  title: "Components/HoverCard",
  component: HoverCard,
  parameters: {
    // The card centres on its trigger; give it room on both sides.
    layout: "centered",
    docs: {
      description: {
        component: `
A card that previews what a link points to, opened by hovering or focusing
the link. Touch has no hover, so keep the card supplementary: everything in
it must also be reachable by following the link.

\`\`\`tsx
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@keystoneui/react/hover-card";

<HoverCard>
  <HoverCardTrigger href="/people/priya">@priya</HoverCardTrigger>
  <HoverCardContent>…</HoverCardContent>
</HoverCard>
\`\`\`
`,
      },
    },
  },
} satisfies Meta<typeof HoverCard>;

export default meta;
type Story = StoryObj<typeof meta>;

type RealUser = typeof import("vitest/browser").userEvent;

/** Vitest's real (Playwright) input; absent when Storybook runs the play. */
const realUser = () =>
  (globalThis as { __realUserEvent?: RealUser }).__realUserEvent;

/** A role query option, kept out of story-name scans. */
const named = (accessibleName: string | RegExp) => ({ name: accessibleName });

const card = () =>
  document.querySelector<HTMLElement>('[data-slot="hover-card-content"]');

/**
 * A profile preview on a mention. Keyboard focus opens it as hover does, and
 * Escape closes it. The card paints the popover surface and sits on the
 * popover layer.
 */
export const Default: Story = {
  render: () => <HoverCardDefault />,
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole("link", named("@priya"));
    await expect(trigger).toHaveAttribute("data-slot", "hover-card-trigger");
    await expect(card()).toBeNull();

    const user = realUser();
    if (!user) {
      // Synthetic focus is not :focus-visible, which Base UI waits for; the
      // keyboard and hover checks need Vitest's real input.
      return;
    }

    await user.tab();
    await expect(trigger).toHaveFocus();
    await waitFor(() => expect(card()).toBeVisible(), { timeout: 2000 });
    const content = card() as HTMLElement;
    // Opened by focus, so base.css drops the transition.
    await expect(content).toHaveAttribute("data-instant", "focus");
    await expect(content).toHaveTextContent("Priya Silva");
    await expect(content).toHaveClass("bg-popover");
    await expect(
      getComputedStyle(content.parentElement as HTMLElement).zIndex
    ).toBe("60");

    await user.keyboard("{Escape}");
    await waitFor(() => expect(card()).toBeNull());

    await user.hover(trigger);
    await waitFor(() => expect(card()).toBeVisible(), { timeout: 2000 });
    await user.unhover(trigger);
    await waitFor(() => expect(card()).toBeNull(), { timeout: 2000 });
  },
};

/** A link preview inside a sentence; the link itself still navigates. */
export const LinkPreview: Story = {
  render: () => <HoverCardLinkPreview />,
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole(
      "link",
      named(/continuous integration guide/)
    );
    await expect(link).toHaveAttribute(
      "href",
      "https://pnpm.io/continuous-integration"
    );

    const user = realUser();
    if (!user) {
      return;
    }
    await user.hover(link);
    await waitFor(() => expect(card()).toBeVisible(), { timeout: 2000 });
    await expect(card()).toHaveTextContent("Continuous integration");
    await user.unhover(link);
    await waitFor(() => expect(card()).toBeNull(), { timeout: 2000 });
  },
};

/** `delay` and `closeDelay` on the trigger tune how fast the card reacts. */
export const Delay: Story = {
  render: () => <HoverCardDelay />,
  play: async ({ canvasElement }) => {
    const user = realUser();
    if (!user) {
      return;
    }
    const canvas = within(canvasElement);
    // Time each card from hover to visible. Compared with each other rather
    // than with a wall-clock bound, so a slow runner slows both alike.
    const timeToOpen = async (name: string) => {
      const link = canvas.getByRole("link", named(name));
      const start = performance.now();
      await user.hover(link);
      await waitFor(() => expect(card()).toBeVisible(), { timeout: 2000 });
      const elapsed = performance.now() - start;
      await user.unhover(link);
      await waitFor(() => expect(card()).toBeNull(), { timeout: 2000 });
      return elapsed;
    };
    const fallback = await timeToOpen("Default delay");
    const short = await timeToOpen("Short delay");
    // 600ms against 200ms: the short card wins by a wide margin.
    await expect(fallback - short).toBeGreaterThan(200);
  },
};
