import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
  type AvatarProps,
} from "@keystoneui/react/avatar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import {
  DEMO_PEOPLE,
  IMAGE_SIZES,
  IMAGES,
  INITIALS,
  NUMBERS,
  WORST_CASE_PEOPLE,
  type WorstCasePerson,
} from "./fixtures";
import { WorstCaseFrame, worstCaseRoot, worstCaseRoots } from "./frame";

/**
 * Avatar under worst-case data, at 320px.
 *
 * What Avatar renders, and where it comes from:
 *
 * | Value             | Source                  | Limit           |
 * | ----------------- | ----------------------- | --------------- |
 * | image             | `AvatarImage` `src`     | any size, 404s  |
 * | initials          | `AvatarFallback` child  | none found      |
 * | size              | `size` prop             | xs, sm, default, lg |
 * | members shown     | `AvatarGroup` children  | none found      |
 * | members not shown | `AvatarGroupCount` text | none found      |
 *
 * Stories: Demo (kind data), WorstCase, Empty (no members), One (one member,
 * and a count of exactly 1), Huge (a four-digit count at every group size,
 * in RTL and at 200% text).
 */
const meta = {
  title: "Testing/Worst case/Avatar",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const COUNT = new Intl.NumberFormat("en-US");
const SIZES: NonNullable<AvatarProps["size"]>[] = ["xs", "sm", "default", "lg"];

function PersonAvatar({
  person,
  size,
}: {
  person: WorstCasePerson;
  size?: AvatarProps["size"];
}) {
  return (
    <Avatar size={size}>
      {person.avatarUrl ? (
        <AvatarImage alt={person.name ?? person.email} src={person.avatarUrl} />
      ) : null}
      <AvatarFallback>{person.initials}</AvatarFallback>
    </Avatar>
  );
}

/** A workspace's member stack: the first few faces and a count of the rest. */
function MemberStack({
  people,
  size,
  total,
}: {
  people: readonly WorstCasePerson[];
  size?: AvatarProps["size"];
  total: number;
}) {
  const rest = total - people.length;
  return (
    <AvatarGroup data-testid="members">
      {people.map((person) => (
        <PersonAvatar key={person.id} person={person} size={size} />
      ))}
      {rest > 0 ? (
        <AvatarGroupCount>+{COUNT.format(rest)}</AvatarGroupCount>
      ) : null}
    </AvatarGroup>
  );
}

/**
 * Every avatar under `root` is still a circle, none squished. A count is
 * the height of its group's avatars and at least as wide: a circle, or a
 * pill for a long count.
 */
async function expectRound(root: HTMLElement) {
  const avatars = [...root.querySelectorAll('[data-slot="avatar"]')];
  const squished = avatars
    .map((part) => ({ part, box: part.getBoundingClientRect() }))
    .filter(({ box }) => Math.abs(box.width - box.height) >= 0.5)
    .map(({ part, box }) => `${part.textContent}: ${box.width}×${box.height}`);
  await expect(squished).toEqual([]);
  const counts = [...root.querySelectorAll('[data-slot="avatar-group-count"]')];
  const misfit = counts
    .map((count) => {
      const box = count.getBoundingClientRect();
      const avatar = count.parentElement?.querySelector('[data-slot="avatar"]');
      const height = avatar?.getBoundingClientRect().height ?? box.height;
      return { count, box, height };
    })
    .filter(
      ({ box, height }) =>
        Math.abs(box.height - height) >= 0.5 || box.width < box.height - 0.5
    )
    .map(
      ({ count, box, height }) =>
        `${count.textContent}: ${box.width}×${box.height}, avatars ${height}px`
    );
  await expect(misfit).toEqual([]);
}

/** A loaded image is its fixture's size, cropped into a square box. */
async function expectCropped(
  image: HTMLImageElement | null,
  size: { width: number; height: number }
) {
  await expect(image).not.toBe(null);
  const { naturalWidth, naturalHeight } = image as HTMLImageElement;
  await expect({ naturalWidth, naturalHeight }).toEqual({
    naturalWidth: size.width,
    naturalHeight: size.height,
  });
  await expect(getComputedStyle(image as Element).objectFit).toBe("cover");
  const { width, height } = (image as Element).getBoundingClientRect();
  await expect(width).toBeCloseTo(height, 0);
}

/** Resolves true once `src` has failed to load, false if it loads. */
const fails = (src: string) =>
  new Promise<boolean>((resolve) => {
    const probe = new Image();
    probe.onload = () => resolve(false);
    probe.onerror = () => resolve(true);
    probe.src = src;
  });

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <MemberStack people={DEMO_PEOPLE} total={5} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await layoutSettled();
    const root = worstCaseRoot(canvasElement);
    await expectRound(root);
    expectNoOverflow(root);
  },
};

/**
 * Five of 1,284 members: a broken image, a 4000×200 panorama, a 200×4000
 * screenshot, a one-letter name and a ZWJ emoji, then "+1,279". Below, the
 * widest Latin initials at every size, and initials in other scripts.
 */
export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <div className="flex flex-col gap-4">
        <MemberStack
          people={WORST_CASE_PEOPLE.slice(0, 5)}
          total={NUMBERS.thousands}
        />
        <div className="flex items-center gap-2" data-testid="sizes">
          {SIZES.map((size) => (
            <Avatar key={size} size={size}>
              <AvatarFallback>{INITIALS.widest}</AvatarFallback>
            </Avatar>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[
            INITIALS.accentedCapital,
            INITIALS.stackedDiacritics,
            INITIALS.cjk,
            INITIALS.rtl,
            INITIALS.emojiFirst,
            INITIALS.zwjEmoji,
          ].map((initials) => (
            <Avatar key={initials}>
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
          ))}
        </div>
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    const members = root.querySelector(
      '[data-testid="members"]'
    ) as HTMLElement;

    // The fixture really is broken, so the first face must be its initials.
    await expect(await fails(IMAGES.missing)).toBe(true);
    // The panorama and the screenshot load; the broken image never does.
    await waitFor(() =>
      expect(members.querySelectorAll("img")).toHaveLength(2)
    );
    await expect(members).toHaveTextContent(INITIALS.longHyphenated);

    // Any aspect ratio is cropped into the circle, not squeezed into it.
    const image = (person: WorstCasePerson) =>
      members.querySelector<HTMLImageElement>(`img[alt="${person.name}"]`);
    await expectCropped(image(WORST_CASE_PEOPLE[1]), IMAGE_SIZES.panorama);
    await expectCropped(image(WORST_CASE_PEOPLE[3]), IMAGE_SIZES.tall);

    await layoutSettled();
    await expectRound(root);
    expectNoOverflow(root);
  },
};

/** No members: the stack renders nothing, and no "+0". */
export const Empty: Story = {
  render: () => (
    <WorstCaseFrame>
      <MemberStack people={[]} total={NUMBERS.zero} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await layoutSettled();
    const root = worstCaseRoot(canvasElement);
    const members = root.querySelector(
      '[data-testid="members"]'
    ) as HTMLElement;
    await expect(members.children).toHaveLength(0);
    await expect(members).toHaveTextContent("");
    expectNoOverflow(root);
  },
};

/** One member and no count; then one shown and exactly one more, "+1". */
export const One: Story = {
  render: () => (
    <WorstCaseFrame>
      <div className="flex flex-col gap-4">
        <MemberStack
          people={WORST_CASE_PEOPLE.slice(0, 1)}
          total={NUMBERS.one}
        />
        <MemberStack
          people={WORST_CASE_PEOPLE.slice(0, 1)}
          total={NUMBERS.one + 1}
        />
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await layoutSettled();
    const root = worstCaseRoot(canvasElement);
    const [alone, withCount] = root.querySelectorAll<HTMLElement>(
      '[data-testid="members"]'
    );
    await expect(
      alone.querySelectorAll('[data-slot="avatar-group-count"]')
    ).toHaveLength(0);
    await expect(
      withCount.querySelector('[data-slot="avatar-group-count"]')
    ).toHaveTextContent(/^\+1$/);
    await expectRound(root);
    expectNoOverflow(root);
  },
};

function Stacks() {
  return (
    <div className="flex flex-col gap-4">
      {(["sm", "default", "lg"] as const).map((size) => (
        <MemberStack
          key={size}
          people={DEMO_PEOPLE.slice(0, 3)}
          size={size}
          total={NUMBERS.thousands}
        />
      ))}
      <MemberStack people={DEMO_PEOPLE.slice(0, 3)} total={5} />
    </div>
  );
}

async function expectCountsHold(root: HTMLElement) {
  await expectRound(root);
  expectNoOverflow(root);
  const counts = [...root.querySelectorAll('[data-slot="avatar-group-count"]')];
  await expect(counts.map((count) => count.textContent)).toEqual([
    "+1,281",
    "+1,281",
    "+1,281",
    "+2",
  ]);
  const short = (counts.at(-1) as Element).getBoundingClientRect();
  await expect(short.width).toBeCloseTo(short.height, 0);
}

/**
 * "+1,281" at every group size, and in RTL, then "+2": a long count is a
 * pill the avatars' height, a short one stays a circle.
 */
export const Huge: Story = {
  render: () => (
    <div className="flex flex-wrap items-start">
      <WorstCaseFrame>
        <Stacks />
      </WorstCaseFrame>
      <WorstCaseFrame dir="rtl">
        <Stacks />
      </WorstCaseFrame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await layoutSettled();
    for (const root of worstCaseRoots(canvasElement)) {
      // biome-ignore lint/performance/noAwaitInLoops: one frame at a time
      await expectCountsHold(root);
    }
  },
};

/**
 * The same at 200% text. Its own story: the root font size is page-wide, so
 * a 200% frame beside the others would scale them too.
 */
export const HugeLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Stacks />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await layoutSettled();
    await expectCountsHold(worstCaseRoot(canvasElement));
  },
};
