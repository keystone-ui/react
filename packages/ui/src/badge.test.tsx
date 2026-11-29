import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { Badge, BadgeDot, badgeVariants } from "./badge";

/** The style prop and its two values. */
const STYLE_PROP = "appearance";
const SOLID = "solid";
const SOFT = "soft";
const APPEARANCES = [SOLID, SOFT] as const;
/** The red tone answers to two names that draw the same Badge. */
const RED_NAMES = ["error", "destructive"] as const;
const STATUS_NAMES = ["success", "warning", "info", ...RED_NAMES] as const;

/** A fill with an alpha step, such as `bg-green-700/15`. */
const TINTED_FILL = /(^|\s)(dark:)?bg-[a-z]+-\d+\//;

/** A class that paints a palette step, with or without a `dark:` prefix. */
/** A palette step, or a soft text colour given as an arbitrary OKLCH value. */
const PALETTE_CLASS =
  /(^|:)((bg|text|border)-(green|amber|blue|red)-\d|text-\[oklch\()/;

/**
 * The red tone keeps the focus-ring colour the old `destructive` Badge gave a
 * consumer who adds a ring width (`focus-visible:ring-2`).
 */
const RED_RING = [
  "focus-visible:ring-destructive/20",
  "dark:focus-visible:ring-destructive/40",
];

/** A border colour other than the base transparent one. */
const OWN_BORDER = /^(dark:)?border-(?!transparent$)[a-z]/;

const WHITESPACE = /\s+/;

/** A label with nothing but its text: the dot adds none. */
const ONLY_ACTIVE = /^Active$/;

/** A hover class that applies whatever element the Badge renders as. */
const UNCONDITIONAL_HOVER = /^(dark:)?hover:/;

const classList = (className: string) =>
  className.split(WHITESPACE).filter(Boolean);

/** Every attribute of an element, by name. */
const attributesOf = (element: Element) =>
  Object.fromEntries(
    Array.from(element.attributes, ({ name, value }) => [name, value])
  );

type Hue = "green" | "amber" | "blue" | "red";
const TONE_OF: Record<(typeof STATUS_NAMES)[number], Hue> = {
  success: "green",
  warning: "amber",
  info: "blue",
  [RED_NAMES[0]]: "red",
  [RED_NAMES[1]]: "red",
} as Record<(typeof STATUS_NAMES)[number], Hue>;

/**
 * The expected palette: solid fill and text; soft is a borderless 10% tint
 * (15% for amber and in dark mode) with its text step.
 */
const PALETTE: Record<Hue, Record<(typeof APPEARANCES)[number], string[]>> = {
  green: {
    [SOLID]: [
      "bg-green-700",
      "text-green-50",
      "dark:bg-green-500",
      "dark:text-green-950",
    ],
    [SOFT]: [
      "bg-green-700/10",
      "text-green-800",
      "dark:bg-green-500/15",
      "dark:text-green-400",
    ],
  },
  amber: {
    [SOLID]: ["bg-amber-400", "text-amber-950"],
    [SOFT]: [
      "bg-amber-400/15",
      "text-[oklch(53.6%_0.163_48.998)]",
      "dark:text-amber-400",
    ],
  },
  blue: {
    [SOLID]: [
      "bg-blue-600",
      "text-blue-50",
      "dark:bg-blue-400",
      "dark:text-blue-950",
    ],
    [SOFT]: [
      "bg-blue-600/10",
      "text-blue-700",
      "dark:bg-blue-400/15",
      "dark:text-[oklch(72.1%_0.165_254.624)]",
    ],
  },
  red: {
    [SOLID]: [
      "bg-red-700",
      "text-red-50",
      "dark:bg-red-400",
      "dark:text-red-950",
    ],
    [SOFT]: [
      "bg-red-700/10",
      "text-[oklch(49.1%_0.213_27.518)]",
      "dark:bg-red-400/15",
      "dark:text-[oklch(75.5%_0.191_22.216)]",
    ],
  },
};

describe("Badge", () => {
  test("renders correctly with default props", () => {
    render(<Badge>New</Badge>);
    const badge = screen.getByText("New");
    expect(badge).toBeInTheDocument();
    expect(badge.tagName).toBe("SPAN");
  });

  test('has data-slot="badge"', () => {
    render(<Badge>Slotted</Badge>);
    const badge = screen.getByText("Slotted");
    expect(badge).toHaveAttribute("data-slot", "badge");
  });

  // ---------------------------------------------------------------------------
  // Variants
  // ---------------------------------------------------------------------------

  test("applies default variant classes", () => {
    render(<Badge>Default</Badge>);
    const badge = screen.getByText("Default");
    expect(badge).toHaveClass("bg-primary");
    expect(badge).toHaveClass("text-primary-foreground");
  });

  test("applies secondary variant classes", () => {
    render(<Badge variant="secondary">Secondary</Badge>);
    const badge = screen.getByText("Secondary");
    // Quieter than body text: a badge is a label beside content, not content.
    expect(badge).toHaveClass("text-foreground/70");
    expect(badge).not.toHaveClass("text-secondary-foreground");
  });

  test("secondary keeps its fill on a selected row", () => {
    // --secondary and --muted are the same colour, so a bg-secondary Badge
    // vanished on a selected or hovered table row. A translucent tint is a
    // step darker than whatever row it sits on.
    render(<Badge variant="secondary">Filled</Badge>);
    const badge = screen.getByText("Filled");
    expect(badge).toHaveClass("bg-foreground/6");
    expect(badge).not.toHaveClass("bg-secondary");
    // Borderless: a frame is what sets outline apart.
    expect(badge).toHaveClass("border-transparent");
  });

  test("applies outline variant classes", () => {
    render(<Badge variant="outline">Outline</Badge>);
    const badge = screen.getByText("Outline");
    expect(badge).toHaveClass("border-border");
    expect(badge).toHaveClass("text-foreground/70");
  });

  test("applies ghost variant classes", () => {
    render(<Badge variant="ghost">Ghost</Badge>);
    const badge = screen.getByText("Ghost");
    expect(badge).toBeInTheDocument();
  });

  test("a ghost Badge only reacts to hover when it is a link or a button", () => {
    // A hover fill on a static <span> says "click me" when nothing happens.
    render(<Badge variant="ghost">Static</Badge>);
    const unconditionalHover = classList(
      screen.getByText("Static").className
    ).filter((c) => UNCONDITIONAL_HOVER.test(c));
    expect(unconditionalHover).toEqual([]);
    expect(screen.getByText("Static")).toHaveClass(
      "[a]:hover:bg-muted",
      "[button]:hover:bg-muted"
    );
  });

  test("sizes icons and pads the icon side as separate classes", () => {
    // A lost space once fused these two into one class Tailwind ignores,
    // leaving icons at 24px and no padding beside them.
    const classes = classList(badgeVariants());
    expect(classes).toContain("has-data-[icon=inline-start]:pl-1.5");
    expect(classes).toContain("has-data-[icon=inline-end]:pr-1.5");
    expect(classes).toContain("[&_svg:not([class*='size-'])]:size-3");
  });

  test("default size is regular weight, sm is medium", () => {
    // 12px reads as a quiet label at 400; 10px needs 500 to stay legible,
    // above all as light text on a solid fill.
    render(
      <>
        <Badge>Regular</Badge>
        <Badge size="sm">Small</Badge>
      </>
    );
    const regular = screen.getByText("Regular");
    expect(regular).toHaveClass("font-normal");
    expect(regular).not.toHaveClass("font-medium");
    expect(screen.getByText("Small")).toHaveClass("font-medium");
    expect(screen.getByText("Small")).not.toHaveClass("font-normal");
  });

  test("applies link variant classes", () => {
    render(<Badge variant="link">Link</Badge>);
    const badge = screen.getByText("Link");
    expect(badge).toHaveClass("text-primary");
    expect(badge).toHaveClass("underline-offset-2");
  });

  // ---------------------------------------------------------------------------
  // Status tones × appearances
  // ---------------------------------------------------------------------------

  describe("status tones", () => {
    const BADGE = "status badge";
    const classesOf = (props: Record<string, unknown>) => {
      const { unmount } = render(<Badge {...props}>{BADGE}</Badge>);
      const badge = screen.getByText(BADGE);
      const result = {
        className: badge.className,
        variant: badge.getAttribute("data-variant"),
        appearance: badge.getAttribute(`data-${STYLE_PROP}`),
        attributes: attributesOf(badge),
      };
      unmount();
      return result;
    };

    const cases = STATUS_NAMES.flatMap((name) =>
      APPEARANCES.map((appearance) => [name, appearance] as const)
    );

    test.each(cases)(
      "%s in %s draws the expected palette",
      (name, appearance) => {
        render(
          <Badge variant={name} {...{ [STYLE_PROP]: appearance }}>
            {BADGE}
          </Badge>
        );
        const badge = screen.getByText(BADGE);
        expect(badge).toHaveAttribute("data-variant", name);
        expect(badge).toHaveAttribute(`data-${STYLE_PROP}`, appearance);
        for (const cls of PALETTE[TONE_OF[name]][appearance]) {
          expect(badge).toHaveClass(cls);
        }
        // A linked status Badge keeps its fill on hover and is underlined. The
        // offset is 2px, as for the link variant: Badge clips overflow, and at
        // size="sm" a 4px offset puts the underline outside the 16px box.
        expect(badge).toHaveClass("[a]:hover:underline");
        expect(badge).toHaveClass("underline-offset-2");
        expect(badge.className).not.toContain("hover:bg-");
        if (appearance === SOLID) {
          expect(badge.className).not.toMatch(TINTED_FILL);
        }
        // Both appearances are borderless: the row lines of a table already
        // frame each cell, so the base transparent border stays.
        expect(badge).toHaveClass("border-transparent");
        expect(
          classList(badge.className).filter((c) => OWN_BORDER.test(c))
        ).toEqual([]);
        // Exactly the expected palette steps, and no other dark-mode class.
        const classes = classList(badge.className);
        const expected = PALETTE[TONE_OF[name]][appearance];
        expect(classes.filter((c) => PALETTE_CLASS.test(c)).sort()).toEqual(
          [...expected].sort()
        );
        const ring = TONE_OF[name] === "red" ? RED_RING : [];
        expect(classes.filter((c) => c.startsWith("dark:")).sort()).toEqual(
          [...expected, ...ring].filter((c) => c.startsWith("dark:")).sort()
        );
      }
    );

    test.each(cases)(
      "badgeVariants() for %s in %s returns merged classes",
      (name, appearance) => {
        const classes = classList(
          badgeVariants({ variant: name, [STYLE_PROP]: appearance })
        );
        // Used directly on an element, the helper returns every palette class
        // and exactly one border colour, so the stylesheet never has to pick.
        for (const cls of PALETTE[TONE_OF[name]][appearance]) {
          expect(classes).toContain(cls);
        }
        expect(classes.filter((c) => c.startsWith("border-"))).toEqual([
          "border-transparent",
        ]);
      }
    );

    test.each(
      RED_NAMES.flatMap((name) => APPEARANCES.map((a) => [name, a] as const))
    )(
      "%s in %s keeps the old focus-ring colour under a custom ring width",
      (name, appearance) => {
        render(
          <Badge
            className="focus-visible:ring-2"
            render={<a href="#details" />}
            variant={name}
            {...{ [STYLE_PROP]: appearance }}
          >
            {BADGE}
          </Badge>
        );
        const badge = screen.getByText(BADGE);
        expect(badge).toHaveClass("focus-visible:ring-2");
        for (const cls of RED_RING) {
          expect(badge).toHaveClass(cls);
        }
      }
    );

    test.each(STATUS_NAMES)(
      "%s is soft when no appearance is given",
      (name) => {
        const implicit = classesOf({ variant: name });
        const explicit = classesOf({ variant: name, [STYLE_PROP]: SOFT });
        expect(implicit).toEqual(explicit);
        expect(implicit.appearance).toBe(SOFT);
      }
    );

    test.each(APPEARANCES)(
      "both names of the red tone draw the same Badge in %s",
      (appearance) => {
        const [first, second] = RED_NAMES.map((name) =>
          classesOf({ variant: name, [STYLE_PROP]: appearance })
        );
        expect(first.className).toBe(second.className);
        expect(first.appearance).toBe(second.appearance);
        // data-variant reports the name that was passed, so selectors on
        // either name keep matching.
        expect(first.variant).toBe(RED_NAMES[0]);
        expect(second.variant).toBe(RED_NAMES[1]);
      }
    );

    test.each(["default", "secondary", "outline", "ghost", "link"] as const)(
      "%s ignores the appearance prop",
      (variant) => {
        const plain = classesOf({ variant });
        const solid = classesOf({ variant, [STYLE_PROP]: SOLID });
        const soft = classesOf({ variant, [STYLE_PROP]: SOFT });
        // The whole attribute map, so neither a data attribute nor the prop
        // itself reaches the element.
        expect(solid.attributes).toEqual(plain.attributes);
        expect(soft.attributes).toEqual(plain.attributes);
        expect(plain.attributes).not.toHaveProperty(STYLE_PROP);
        expect(plain.attributes).not.toHaveProperty(`data-${STYLE_PROP}`);
      }
    );
  });

  // ---------------------------------------------------------------------------
  // Sizes
  // ---------------------------------------------------------------------------

  test("applies default size", () => {
    render(<Badge size="default">Default Size</Badge>);
    const badge = screen.getByText("Default Size");
    expect(badge).toHaveClass("text-xs");
    expect(badge).toHaveClass("h-5");
  });

  test("applies sm size", () => {
    render(<Badge size="sm">Small</Badge>);
    const badge = screen.getByText("Small");
    expect(badge).toHaveClass("text-[10px]");
    expect(badge).toHaveClass("h-4");
  });

  // ---------------------------------------------------------------------------
  // Custom className
  // ---------------------------------------------------------------------------

  test("applies custom className", () => {
    render(<Badge className="test-class">Custom Class</Badge>);
    const badge = screen.getByText("Custom Class");
    expect(badge).toHaveClass("test-class");
  });

  // ---------------------------------------------------------------------------
  // Render prop
  // ---------------------------------------------------------------------------

  test("renders as an anchor when render prop is an <a>", () => {
    render(<Badge render={<a href="/link" />}>Link Badge</Badge>);
    const link = screen.getByText("Link Badge");
    expect(link.tagName).toBe("A");
    expect(link).toHaveAttribute("href", "/link");
    expect(link).toHaveAttribute("data-slot", "badge");
  });

  test("renders as a button when render prop is a <button>", () => {
    render(<Badge render={<button type="button" />}>Button Badge</Badge>);
    const button = screen.getByRole("button", { name: "Button Badge" });
    expect(button).toBeInTheDocument();
    expect(button.tagName).toBe("BUTTON");
    expect(button).toHaveAttribute("data-slot", "badge");
  });

  test("merges variant classes onto rendered element", () => {
    render(
      <Badge render={<a href="#" />} variant="secondary">
        Styled Link
      </Badge>
    );
    const link = screen.getByText("Styled Link");
    expect(link.tagName).toBe("A");
    expect(link).toHaveClass("bg-foreground/6");
    expect(link).toHaveClass("text-foreground/70");
  });

  // ---------------------------------------------------------------------------
  // BadgeDot
  // ---------------------------------------------------------------------------

  describe("BadgeDot", () => {
    test("is an icon: a decorative svg child on the inline-start side", () => {
      render(
        <Badge variant="success">
          <BadgeDot data-testid="dot" />
          Active
        </Badge>
      );
      const dot = screen.getByTestId("dot");
      expect(dot.tagName.toLowerCase()).toBe("svg");
      expect(dot).toHaveAttribute("data-slot", "badge-dot");
      expect(dot).toHaveAttribute("data-icon", "inline-start");
      expect(dot).toHaveAttribute("aria-hidden", "true");
      expect(dot).toHaveClass("fill-current", "size-1.5");
      // The dot adds nothing to the Badge's text.
      expect(screen.getByText("Active")).toHaveTextContent(ONLY_ACTIVE);
    });

    test("takes data-icon like any icon, for the trailing side", () => {
      render(<BadgeDot data-icon="inline-end" data-testid="dot" />);
      expect(screen.getByTestId("dot")).toHaveAttribute(
        "data-icon",
        "inline-end"
      );
    });

    test("takes a className, so a consumer can recolour it", () => {
      render(<BadgeDot className="fill-red-500" data-testid="dot" />);
      const dot = screen.getByTestId("dot");
      expect(dot).toHaveClass("fill-red-500");
      expect(dot).not.toHaveClass("fill-current");
    });
  });
});
