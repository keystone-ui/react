import { describe, expect, it } from "vitest";
import { expandBlockPreviews } from "../lib/block-source";
import { readMdxSource } from "../lib/read-mdx-source";

describe("block previews in LLM docs", () => {
  it("exposes the shared menu import and the block field definitions after the guide", async () => {
    const body = await expandBlockPreviews(
      await readMdxSource("blocks/leads-01"),
      true
    );
    expect(body).not.toContain("<BlockPreview");
    expect(body).toContain("`lead-filters.ts`");
    expect(body).toContain(
      'import { FilterMenu } from "@/components/ui/filter-menu"'
    );
    expect(body).toContain("createFilterModel(FILTER_FIELDS");
    expect(body.indexOf("## Features")).toBeLessThan(
      body.indexOf("## Source files")
    );
  });
  it("keeps the file index and registry link in the combined guide", async () => {
    const body = await expandBlockPreviews(
      await readMdxSource("blocks/leads-01"),
      false
    );
    expect(body).toContain("https://keystoneui.io/r/leads-01.json");
    expect(body).toContain("`lead-view-menu.tsx`");
    expect(body).not.toContain(
      'import { FilterMenu } from "@/components/ui/filter-menu"'
    );
  });
  it("also resolves single-file blocks", async () => {
    const body = await expandBlockPreviews(
      await readMdxSource("blocks/signin-01"),
      true
    );
    expect(body).toContain("export function SignInForm");
  });
  it("fails the build if a block is missing", async () => {
    await expect(
      expandBlockPreviews('<BlockPreview name="block-missing-01" />', true)
    ).rejects.toThrow("missing-01.json");
  });
});
