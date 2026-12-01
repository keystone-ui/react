import type { EmojiData } from "@keystoneui/react/emoji-picker";

/**
 * A small, fixed data set instead of frimousse's download from jsDelivr, so
 * the stories and their tests run offline and show the same grid on every
 * machine. `emojiVersion` is pinned for the same reason: otherwise frimousse
 * probes which emoji the system font can draw.
 */
export const FIXTURE: EmojiData = {
  categories: [
    { index: 0, label: "Smileys & emotion" },
    { index: 1, label: "Objects" },
    { index: 2, label: "Symbols" },
  ],
  emojis: (
    [
      ["😀", 0, "grinning face", ["smile", "happy"]],
      ["😊", 0, "smiling face with smiling eyes", ["blush"]],
      ["😎", 0, "smiling face with sunglasses", ["cool"]],
      ["🤝", 0, "handshake", ["deal", "agreement"]],
      ["🎉", 0, "party popper", ["celebrate"]],
      ["🔥", 0, "fire", ["hot", "lit"]],
      ["💼", 1, "briefcase", ["work", "business"]],
      ["📈", 1, "chart increasing", ["growth", "up"]],
      ["💰", 1, "money bag", ["cash", "deal"]],
      ["📅", 1, "calendar", ["date"]],
      ["📞", 1, "telephone receiver", ["call"]],
      ["🚀", 1, "rocket", ["launch", "fast"]],
      ["⭐", 2, "star", ["favourite"]],
      ["✅", 2, "check mark button", ["done"]],
      ["❗", 2, "red exclamation mark", ["urgent"]],
      ["🔒", 2, "locked", ["private"]],
    ] as const
  ).map(([emoji, category, label, tags]) => ({
    category,
    emoji,
    label,
    tags: [...tags],
    version: 1,
  })),
  locale: "en",
  skinTones: {
    dark: "dark skin tone",
    light: "light skin tone",
    medium: "medium skin tone",
    "medium-dark": "medium-dark skin tone",
    "medium-light": "medium-light skin tone",
  },
};

export const resolveFixture = () => FIXTURE;
