import type { ContentType } from "./content-types";

/**
 * The search tag for a docs page. Component and block pages get their own
 * tags, so the search dialog can scope a query to "Components". Every other
 * page is tagged with its Diátaxis content type; troubleshooting pages count
 * as guides, and a page that declares none is tagged "Docs".
 */
export function searchTag(
  slugs: readonly string[],
  contentType: ContentType | undefined
): string {
  if (slugs[0] === "components") {
    return "Components";
  }
  if (slugs[0] === "blocks") {
    return "Blocks";
  }
  if (contentType === "Troubleshooting") {
    return "How-to";
  }
  return contentType ?? "Docs";
}

/**
 * The filters the search dialog offers, by reader need. Each value is a tag
 * `searchTag` assigns. Landing pages carry no filter of their own and show
 * up when no filter is set.
 */
export const SEARCH_FILTERS = [
  { name: "Guides", value: "How-to" },
  { name: "Concepts", value: "Conceptual" },
  { name: "Reference", value: "Reference" },
  { name: "Components", value: "Components" },
  { name: "Blocks", value: "Blocks" },
  { name: "Tutorials", value: "Tutorial" },
] as const;
