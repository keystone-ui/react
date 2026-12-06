import type { Meta, StoryObj } from "@storybook/react-vite";
import { Bell, Home, Inbox, Settings, User } from "lucide-react";
import type { ComponentProps } from "react";
import { expect, userEvent, within } from "storybook/test";

import BottomNav01 from "../../../docs/demos/blocks/bottom-nav-01";
import CategoryNav01 from "../../../docs/demos/blocks/category-nav-01";
import ProfileDropdown01 from "../../../docs/demos/blocks/profile-dropdown-01";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { LABELS, NAMES, NUMBERS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { animationsFinished, atViewport, expectInViewport } from "./geometry";

/**
 * The small navigation blocks on a 320px phone: bottom-nav-01,
 * category-nav-01 and profile-dropdown-01. Their preview shells take the
 * block's data as an optional prop, so each one is rendered whole with the
 * worst of it.
 *
 * What they render, and where it comes from:
 *
 * | Value                 | Source                        | Limit            |
 * | --------------------- | ----------------------------- | ---------------- |
 * | bar labels            | `items` (bottom-nav-01)       | none             |
 * | bar counts            | `items[].count`               | 99+ above 99     |
 * | category labels       | `items` (category-nav-01)     | none             |
 * | name, initials        | `user` (profile-dropdown-01)  | none             |
 * | notification count    | `user.notifications`          | none             |
 *
 * The bottom bar is `position: fixed` to the viewport and hidden from `md`
 * up, so its stories resize the tester page rather than measure the frame.
 */
const meta = {
  title: "Testing/Worst case/Blocks/Navigation",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

// The preview shells' props are optional as a whole (`= {}`), hence the
// NonNullable around them.
type BarItems = NonNullable<
  NonNullable<ComponentProps<typeof BottomNav01>>["items"]
>;

/** Five cells, three with counts: one digit, two digits and past 99. */
const BAR_ITEMS: BarItems = [
  { href: "/home", icon: <Home />, label: "Home" },
  {
    count: 12,
    countLabel: "12 unread",
    href: "/notifications",
    icon: <Bell />,
    label: "Notifications",
  },
  {
    count: 120,
    countLabel: "120 unread",
    href: "/inbox",
    icon: <Inbox />,
    label: "Inbox",
  },
  {
    count: 3,
    href: "/settings",
    icon: <Settings />,
    label: LABELS.germanCompound,
  },
  { href: "/profile", icon: <User />, label: "Profile" },
];

function barLinks(): HTMLAnchorElement[] {
  return [
    ...document.querySelectorAll<HTMLAnchorElement>(
      '[data-slot="bottom-nav"] a'
    ),
  ];
}

/**
 * A label cut short by its cell carries the whole label as a title, the
 * only way a pointer user (a narrow desktop window) can read it.
 */
function expectClippedLabelsTitled() {
  for (const [index, link] of barLinks().entries()) {
    const label = link.lastElementChild as HTMLElement;
    const item = BAR_ITEMS[index];
    if (label.scrollWidth > label.clientWidth + 1) {
      expect(label.title, `"${item?.label}" is cut short with no title`).toBe(
        item?.label
      );
    }
  }
}

/**
 * Each count badge sits on the inline-end corner of its icon: it may cover
 * that corner, never the icon's inline-start half, whatever the count's
 * width, and it stays inside its own link so it cannot hang over (or take a
 * tap from) the neighbouring cell.
 */
function expectBadgesBesideIcons(dir: "ltr" | "rtl") {
  let checked = 0;
  for (const link of barLinks()) {
    const badge = link.querySelector('[data-slot="badge"]');
    const icon = link.querySelector("svg");
    if (!(badge && icon)) {
      continue;
    }
    checked++;
    const b = badge.getBoundingClientRect();
    const i = icon.getBoundingClientRect();
    const l = link.getBoundingClientRect();
    const middle = i.left + i.width / 2;
    const name = `badge "${badge.textContent}"`;
    if (dir === "ltr") {
      expect(b.left, `${name} covers the icon's start half`).toBeGreaterThan(
        middle
      );
    } else {
      expect(b.right, `${name} covers the icon's start half`).toBeLessThan(
        middle
      );
    }
    expect(b.left, `${name} leaves its link`).toBeGreaterThanOrEqual(
      l.left - 0.5
    );
    expect(b.right, `${name} leaves its link`).toBeLessThanOrEqual(
      l.right + 0.5
    );
  }
  expect(checked).toBe(3);
}

export const BottomNavPhone: Story = {
  render: () => (
    <WorstCaseFrame>
      <BottomNav01 items={BAR_ITEMS} />
    </WorstCaseFrame>
  ),
  play: async () => {
    await atViewport(320, 640, async () => {
      await layoutSettled();
      expect(barLinks()).toHaveLength(5);
      // Past 99 the badge reads 99+; the link still says the real count.
      const inbox = barLinks()[2];
      await expect(
        inbox?.querySelector('[data-slot="badge"]')
      ).toHaveTextContent("99+");
      await expect(inbox).toHaveAccessibleName("Inbox (120 unread)");
      expectClippedLabelsTitled();
      expectBadgesBesideIcons("ltr");
    });
  },
};

export const BottomNavPhoneRtl: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl">
      <BottomNav01 items={BAR_ITEMS} />
    </WorstCaseFrame>
  ),
  play: async () => {
    await atViewport(320, 640, async () => {
      await layoutSettled();
      expectBadgesBesideIcons("rtl");
    });
  },
};

/**
 * At 200% text the icon fills most of its cell, so the badge cannot clear
 * the icon's middle; it must still stay inside its own link.
 */
export const BottomNavLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <BottomNav01 items={BAR_ITEMS} />
    </WorstCaseFrame>
  ),
  play: async () => {
    await atViewport(320, 640, async () => {
      await layoutSettled();
      expectClippedLabelsTitled();
      for (const link of barLinks()) {
        const badge = link.querySelector('[data-slot="badge"]');
        if (!badge) {
          continue;
        }
        const b = badge.getBoundingClientRect();
        const l = link.getBoundingClientRect();
        expect(b.left).toBeGreaterThanOrEqual(l.left - 0.5);
        expect(b.right).toBeLessThanOrEqual(l.right + 0.5);
      }
    });
  },
};

const CATEGORY_ITEMS: NonNullable<
  NonNullable<ComponentProps<typeof CategoryNav01>>["items"]
> = [
  { href: "/browse", icon: Home, label: "All" },
  { href: "/browse/settings", icon: Settings, label: LABELS.germanCompound },
  { href: "/browse/privacy", icon: User, label: LABELS.frenchExpansion },
  { href: "/browse/inbox", icon: Inbox, label: "Inbox" },
];

/** Long labels widen their own chip; the row scrolls inside its Reel. */
export const CategoryNavPhone: Story = {
  render: () => (
    <WorstCaseFrame>
      <CategoryNav01 items={CATEGORY_ITEMS} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await atViewport(320, 640, async () => {
      await layoutSettled();
      expectNoOverflow(worstCaseRoot(canvasElement));
      const canvas = within(canvasElement);
      await expect(
        canvas.getByRole("link", { name: LABELS.frenchExpansion })
      ).toBeInTheDocument();
    });
  },
};

const PROFILE = {
  initials: "KO",
  name: NAMES.longCompound,
  notifications: NUMBERS.thousands,
};

export const ProfileDropdownPhone: Story = {
  render: () => (
    <WorstCaseFrame>
      <ProfileDropdown01 user={PROFILE} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await atViewport(320, 720, async () => {
      await layoutSettled();
      const trigger = within(canvasElement).getByRole("button");
      // Named by the user and the count in words, never "User 99+".
      await expect(trigger).toHaveAccessibleName(
        `${PROFILE.name}, more than 99 unread notifications`
      );
      // The count on the trigger stays inside its circle: 99+ past 99.
      const count = [...trigger.querySelectorAll("span")].find(
        (span) => span.childElementCount === 0 && /\d/.test(span.textContent)
      );
      expect(count, "no count on the trigger").toBeDefined();
      await expect(count).toHaveTextContent("99+");
      if (count) {
        expect(
          count.scrollWidth,
          `count "${count.textContent}" spills out of its circle`
        ).toBeLessThanOrEqual(count.clientWidth);
      }

      await userEvent.click(trigger);
      const menu = await within(document.body).findByRole("menu");
      await animationsFinished(menu);
      await layoutSettled();
      expectInViewport(menu);
      // The name is cut short in the menu's header; its title has it all.
      const name = within(menu).getByText(PROFILE.name);
      expect(name.scrollWidth).toBeGreaterThan(name.clientWidth);
      expect(name.title).toBe(PROFILE.name);
      expectNoOverflow(menu);
      await userEvent.keyboard("{Escape}");
    });
  },
};
