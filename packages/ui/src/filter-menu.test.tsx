import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CalendarDays, Circle, Tag } from "lucide-react";
import { useState } from "react";
import { beforeAll, describe, expect, it } from "vitest";
import {
  type AppliedFilter,
  createFilterModel,
  datePresets,
  type FilterField,
  FilterMenu,
  presetFilter,
  pruneFilters,
} from "./filter-menu";

interface Episode {
  channel: string;
  duration: number;
  published: string;
}
const episode = { channel: "en", duration: 0, published: "2026-01-21" };
const presets = datePresets([{ dir: "this", unit: "day" }]);
const fields: FilterField<Episode>[] = [
  {
    key: "channel",
    label: "Channel",
    icon: Tag,
    kind: "many",
    options: [
      { label: "English", value: "en" },
      { label: "Spanish", value: "es" },
    ],
    operators: [
      { label: "is", value: "is" },
      { label: "is not", value: "is-not" },
    ],
    read: (r) => r.channel,
  },
  {
    key: "duration",
    label: "Seconds",
    icon: Circle,
    kind: "number",
    format: String,
    operators: [{ label: "between", value: "between" }],
    read: (r) => r.duration,
  },
  {
    key: "published",
    label: "Published",
    icon: CalendarDays,
    kind: "date",
    operators: [],
    presets,
    read: (r) => r.published,
  },
];
const model = createFilterModel(fields, new Date(2026, 0, 21));
describe("filter menu model", () => {
  it("derives labels, membership and pruning from consumer fields", () => {
    const channel = { ...model.emptyFilter("channel"), values: ["en"] };
    const draft = model.emptyFilter("duration");
    expect(model.summarize(channel)).toBe("is English");
    expect(model.matches(episode, channel)).toBe(true);
    expect(model.matches(episode, { ...channel, operator: "is-not" })).toBe(
      false
    );
    expect(model.matches(episode, draft)).toBe(true);
    const results: unknown[] = [];
    pruneFilters(model, [channel, draft], (next) => results.push(next));
    pruneFilters(model, [channel], (next) => results.push(next));
    expect(results).toEqual([[channel]]);
  });
  it("keeps a zero upper bound and accepts negative numbers", () => {
    const filter = { ...model.emptyFilter("duration"), values: ["-2", "0"] };
    expect(model.summarize(filter)).toBe("between -2 and 0");
    expect(model.matches(episode, filter)).toBe(true);
    expect(model.matches({ ...episode, duration: 1 }, filter)).toBe(false);
  });
  it("uses the supplied day for relative dates", () => {
    const filter = {
      ...model.emptyFilter("published"),
      date: presetFilter(presets[0]),
    };
    expect(model.matches(episode, filter)).toBe(true);
    expect(model.matches({ ...episode, published: "2026-01-20" }, filter)).toBe(
      false
    );
  });
  it("rejects ambiguous field definitions", () => {
    expect(() => createFilterModel([...fields, fields[0]])).toThrow("unique");
  });
});

it("never treats a partial decimal as a zero bound", () => {
  const range = model.emptyFilter("duration");
  for (const raw of ["-", ",", "1,5", "1e", "0xFF"]) {
    expect(model.isComplete({ ...range, values: [raw] })).toBe(false);
  }
  expect(model.isComplete({ ...range, values: ["1,500.25"] })).toBe(true);
});

function Episodes() {
  const [filters, setFilters] = useState<AppliedFilter[]>([]);
  const visible = filters.every((filter) => model.matches(episode, filter));
  return (
    <>
      <FilterMenu model={model} filters={filters} onChange={setFilters} />
      <output>{visible ? "English episode" : "No match"}</output>
    </>
  );
}

describe("FilterMenu", () => {
  beforeAll(() => {
    Element.prototype.scrollIntoView ??= () => undefined;
  });
  it("applies a field, exposes its summary, and clears without requiring saved views", async () => {
    const user = userEvent.setup();
    render(<Episodes />);
    const button = screen.getByRole("button", { name: "Filter" });
    expect(button).toHaveAttribute("data-slot", "filter-menu");
    await user.click(button);
    await user.click(await screen.findByRole("option", { name: "Channel" }));
    await user.click(await screen.findByRole("option", { name: "Spanish" }));
    expect(screen.getByText("No match")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(await screen.findByText("is Spanish")).toBeVisible();
    expect(screen.queryByText("Save for everyone")).toBeNull();
    await user.click(screen.getByRole("option", { name: "Clear all filters" }));
    expect(screen.getByText("English episode")).toBeVisible();
    expect(screen.queryByText("Applied")).toBeNull();
  });
  it("supports a named disabled trigger", () => {
    render(
      <FilterMenu
        label="Filter episodes"
        disabled
        filters={[]}
        model={model}
        onChange={() => undefined}
      />
    );
    expect(
      screen.getByRole("button", { name: "Filter episodes" })
    ).toBeDisabled();
  });
});

it("finds a field by alias and returns to the list after one choice", async () => {
  const choices = createFilterModel<Episode>([
    {
      key: "language",
      label: "Language",
      keywords: ["locale"],
      kind: "one",
      icon: Tag,
      returnOnSelect: true,
      operators: [{ value: "is", label: "is" }],
      options: [{ value: "en", label: "English" }],
      test: (row, value) => row.channel === value,
    },
  ]);
  function Library() {
    const [filters, setFilters] = useState<AppliedFilter[]>([]);
    return (
      <FilterMenu
        dialogLabel="Episode filters"
        filters={filters}
        onChange={setFilters}
        model={choices}
      />
    );
  }
  const user = userEvent.setup();
  render(<Library />);
  await user.click(screen.getByRole("button", { name: "Filter" }));
  expect(
    await screen.findByRole("dialog", { name: "Episode filters" })
  ).toBeVisible();
  await user.type(screen.getByPlaceholderText("Filter by…"), "locale{Enter}");
  await user.click(await screen.findByRole("option", { name: "English" }));
  expect(await screen.findByText("is English")).toBeVisible();
});
