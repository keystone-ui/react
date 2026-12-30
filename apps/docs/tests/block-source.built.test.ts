import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const read = (route: string) =>
  readFileSync(
    join(import.meta.dirname, "../.next/server/app", `${route}.body`),
    "utf8"
  );
it("publishes the searchable filter menu in the index and the block source on its own route", () => {
  expect(read("llms.txt")).toContain("searchable filter menu");
  const page = read("llms.mdx/docs/blocks/leads-01");
  expect(read("llms.mdx/docs/components/filter-menu")).toContain(
    "@keystoneui/react/filter-menu"
  );
  expect(page).toContain("@/components/ui/filter-menu");
  expect(page).toContain("https://keystoneui.io/r/filter-menu.json");
  expect(page).not.toContain("<BlockPreview");
  expect(read("llms-full.txt")).not.toContain(
    "### registry/default/blocks/leads-01/"
  );
});

it("exposes the counted view switcher and its toolbar example to LLMs", () => {
  expect(read("llms.txt")).toContain("/docs/components/view-switcher");
  const guide = read("llms.mdx/docs/components/view-switcher");
  expect(guide).toContain("@keystoneui/react/view-switcher");
  expect(guide).toContain("@keystoneui/react/filter-menu");
  expect(guide).toContain("onValueChange={setView}");
  expect(read("llms.mdx/docs/blocks/leads-01")).toContain(
    "@/components/ui/view-switcher"
  );
});
