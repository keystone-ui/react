// @vitest-environment node

/**
 * Text-entry controls are 16px on touch devices, 14px only under a fine
 * pointer.
 *
 * iOS Safari zooms the page whenever focus lands on a control whose font is
 * under 16px, and never zooms back out. The old gate was `md:text-sm`, which
 * keyed off width: an iPad is wider than `md`, reports `pointer: coarse`, and
 * zoomed on every input. NativeSelect, CommandInput and ComboboxChips were
 * 14px everywhere. Control *height* comes from `--ks-control-*`, so the
 * 16px font changes nothing about layout.
 *
 * Every `text-sm` token in these files must therefore be
 * `pointer-fine:text-sm` (or `pointer-fine:file:text-sm` for the file
 * button), unless it styles something that never takes focus — those lines
 * are listed in ALLOWED with the reason.
 */

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const SRC_DIR = import.meta.dirname;

/** Component files that render a focusable text-entry control. */
const TEXT_ENTRY_FILES = [
  "input.tsx",
  "textarea.tsx",
  "input-otp.tsx",
  "input-group.tsx",
  "native-select.tsx",
  "command.tsx",
  "combobox.tsx",
  "date-input.tsx",
] as const;

/**
 * Files whose own control class must carry the gated token. input-group and
 * date-input render `Input`/`Textarea` and inherit it, so they are
 * scan-only; ComboboxInput renders InputGroupInput and ComboboxChipsInput
 * inherits from the ComboboxChips wrapper (preflight gives inputs
 * `font: inherit`). ColorPicker's hex field sits in a 14px row and the
 * EmojiPicker search is frimousse's own input, so each sets the gate itself.
 */
const MUST_GATE = [
  "input.tsx",
  "textarea.tsx",
  "input-otp.tsx",
  "native-select.tsx",
  "command.tsx",
  "combobox.tsx",
  "color-picker.tsx",
  "emoji-picker.tsx",
] as const;

/**
 * Files that render a text-entry control only through one of the files
 * above, so the gate reaches it from there.
 */
const INHERITS_GATE: Record<string, string> = {
  "filter-menu.tsx":
    "the field editors use Input and searches use CommandInput",
  "icon-picker.tsx": "the filter is an InputGroupInput",
  "prompt-input.tsx": "the message field is an InputGroupTextarea",
  "questionnaire.tsx": "the free-text answer renders Input",
};

/** Files the discovery pattern matches that render no text-entry control. */
const NOT_TEXT_ENTRY: Record<string, string> = {
  "button-group.tsx": "mentions <input> only in comments",
  "file-upload.tsx": 'its inputs are type="file", which never zoom',
};

/**
 * What a component file looks like when it renders a focusable text field:
 * a native field, a primitive's input or search part, or one of the
 * library's own fields.
 */
const TEXT_ENTRY_MARKER =
  /<input\b|<textarea\b|<select\b|Primitive\.(?:Input|Search)\b|OTPField|contentEditable|<(?:Input|Textarea|InputGroupInput|InputGroupTextarea)\b|render=\{<Input\b/;

/** Any `text-sm` utility with its variant chain, e.g. `md:file:text-sm`. */
const TEXT_SM_TOKEN = /(?:[\w-]+:)*text-sm(?![\w-])/g;
/** Bare `text-base` and its fine-pointer override in one class string (Biome may sort either first). */
const GATED_CLASS =
  /(?<![\w:-])text-base(?![\w-])[^"]*pointer-fine:text-sm|pointer-fine:text-sm[^"]*(?<![\w:-])text-base(?![\w-])/;
const GATED = new Set(["pointer-fine:text-sm", "pointer-fine:file:text-sm"]);

/** Bare `text-sm` lines that style non-focusable parts, each with a reason. */
const ALLOWED: { file: string; lineIncludes: string; reason: string }[] = [
  {
    file: "input-group.tsx",
    lineIncludes: "group/input-group-addon flex",
    reason:
      "addon is an affix/label beside the input and never takes text focus",
  },
  {
    file: "input-group.tsx",
    lineIncludes: '"flex items-center gap-2 text-sm shadow-none"',
    reason: "InputGroupButton is a button; buttons do not trigger focus zoom",
  },
  {
    file: "input-group.tsx",
    lineIncludes:
      "items-center gap-2 whitespace-nowrap text-muted-foreground text-sm",
    reason: "InputGroupText is static text, not a control",
  },
  {
    file: "command.tsx",
    lineIncludes: "py-6 text-center text-sm",
    reason: "CommandEmpty is a message, not a control",
  },
  {
    file: "command.tsx",
    lineIncludes: "group/command-item",
    reason: "CommandItem is an option row; focus stays on the input",
  },
  {
    file: "combobox.tsx",
    lineIncludes:
      "cursor-pointer select-none items-center gap-1.5 rounded-md pr-8",
    reason: "ComboboxItem is an option row; focus stays on the input",
  },
  {
    file: "combobox.tsx",
    lineIncludes: "group-data-empty/combobox-content:flex",
    reason: "ComboboxEmpty is a message, not a control",
  },
];

function ungatedTokens(line: string): string[] {
  return (line.match(TEXT_SM_TOKEN) ?? []).filter((t) => !GATED.has(t));
}

function read(file: string) {
  return readFileSync(join(SRC_DIR, file), "utf-8");
}

describe("text-entry font size", () => {
  it("token check flags width-gated and bare text-sm, passes pointer-fine", () => {
    expect(ungatedTokens('"px-3 text-sm"')).toEqual(["text-sm"]);
    expect(ungatedTokens('"text-base md:text-sm"')).toEqual(["md:text-sm"]);
    expect(ungatedTokens('"file:text-sm"')).toEqual(["file:text-sm"]);
    expect(ungatedTokens('"sm:pointer-fine:text-sm"')).toEqual([
      "sm:pointer-fine:text-sm",
    ]);
    expect(ungatedTokens('"text-base pointer-fine:text-sm"')).toEqual([]);
    expect(ungatedTokens('"file:text-base pointer-fine:file:text-sm"')).toEqual(
      []
    );
    expect(ungatedTokens('"text-small text-sm-foo"')).toEqual([]);
  });

  it("never sets text-sm on a text-entry control without pointer-fine:", () => {
    const offenders: string[] = [];
    const used = new Set<(typeof ALLOWED)[number]>();
    for (const file of TEXT_ENTRY_FILES) {
      read(file)
        .split("\n")
        .forEach((line, i) => {
          if (ungatedTokens(line).length === 0) {
            return;
          }
          const allowed = ALLOWED.find(
            (a) => a.file === file && line.includes(a.lineIncludes)
          );
          if (allowed) {
            used.add(allowed);
            return;
          }
          offenders.push(`${file}:${i + 1} ${ungatedTokens(line).join(" ")}`);
        });
    }
    expect(offenders).toEqual([]);
    // A stale allowlist entry would silently exempt whatever line next
    // happens to match it.
    expect(ALLOWED.filter((a) => !used.has(a)).map((a) => a.reason)).toEqual(
      []
    );
  });

  it.each(MUST_GATE)("%s carries the pointer-fine:text-sm gate", (file) => {
    expect(read(file)).toMatch(GATED_CLASS);
  });

  it("knows every component file that renders a text field", () => {
    // A new component with a field (ColorPicker's hex input shipped at 14px)
    // must be classified here, not left out of the list by accident.
    const known = new Set<string>([
      ...TEXT_ENTRY_FILES,
      ...MUST_GATE,
      ...Object.keys(INHERITS_GATE),
      ...Object.keys(NOT_TEXT_ENTRY),
    ]);
    const discovered = readdirSync(SRC_DIR).filter(
      (file) =>
        file.endsWith(".tsx") &&
        !file.includes(".test.") &&
        !file.includes(".stories.") &&
        TEXT_ENTRY_MARKER.test(read(file))
    );
    expect(discovered.filter((file) => !known.has(file))).toEqual([]);
    // Every classified file still renders a field: a stale entry hides
    // nothing, but it reads as coverage that is not there.
    expect([...known].filter((file) => !discovered.includes(file))).toEqual([]);
  });
});
