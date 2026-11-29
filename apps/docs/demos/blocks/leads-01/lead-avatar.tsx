import { cn } from "@keystoneui/react/utils";
import type { CSSProperties } from "react";

const TOKENS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

/** A small stable hash, so a name always gets the same blend. */
function hash(seed: string) {
  let value = 0;
  for (const char of seed) {
    value = (value * 31 + char.charCodeAt(0)) % 2_147_483_647;
  }
  return value;
}

/**
 * Three chart tokens blended from two corners over a third, placed by the
 * seed. Tokens only, so the blend follows the theme in light and dark.
 */
export function blendFor(seed: string): CSSProperties {
  const value = hash(seed);
  const pick = (offset: number) => TOKENS[(value + offset * 2) % TOKENS.length];
  const x = 15 + (value % 50);
  const y = 10 + (Math.floor(value / 8) % 40);
  return {
    background: [
      `radial-gradient(circle at ${x}% ${y}%, ${pick(1)}, transparent 62%)`,
      `radial-gradient(circle at ${100 - x}% ${100 - y}%, ${pick(2)}, transparent 70%)`,
      pick(0),
    ].join(", "),
  };
}

const SIZES = {
  lg: "size-12 rounded-xl",
  default: "size-8",
  md: "size-6",
  sm: "size-5",
  xs: "size-4",
  chip: "size-3",
} as const;

interface GradientAvatarProps {
  className?: string;
  /** The name the blend comes from; it is not rendered. */
  seed: string;
  /**
   * A company's mark standing on its own (the table, the record header, the
   * timeline) is a rounded square; people, and any mark inside a pill, are
   * round so the curve matches the pill around them.
   */
  shape?: "circle" | "square";
  size?: keyof typeof SIZES;
}

/**
 * A person's or a company's mark: a gradient picked from the name. It is
 * decoration (the name always sits beside it), so it is hidden from
 * assistive technology.
 */
export function GradientAvatar({
  className,
  seed,
  shape = "circle",
  size = "md",
}: GradientAvatarProps) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block shrink-0",
        SIZES[size],
        shape === "circle" && "rounded-full",
        shape === "square" && size !== "lg" && "rounded-[30%]",
        className
      )}
      // An avatar to the chips around it: Badge, Tag and ComboboxChip pad for it.
      data-slot="avatar"
      style={blendFor(seed)}
    />
  );
}
