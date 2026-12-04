"use client";

import { useDocsSearch } from "fumadocs-core/search/client";
import { fetchClient } from "fumadocs-core/search/client/fetch";
import {
  SearchDialog,
  SearchDialogClose,
  SearchDialogContent,
  SearchDialogFooter,
  SearchDialogHeader,
  SearchDialogIcon,
  SearchDialogInput,
  SearchDialogList,
  SearchDialogOverlay,
  type SharedProps,
  TagsList,
  TagsListItem,
} from "fumadocs-ui/components/dialog/search";
import { useMemo, useState } from "react";

import { SEARCH_FILTERS } from "@/lib/search-tag";

/**
 * The docs search dialog with a filter per reader need (lib/search-tag.ts).
 *
 * Fumadocs' default dialog renders its footer, where the filters live, as a
 * sibling of the dialog content, so in 16.17.8 the filters end up on <body>
 * behind the overlay. This one puts the footer inside the content, under the
 * input and above the results: below them, the filters slid down by up to
 * the list's full height each time results arrived, from under the pointer
 * of anyone reaching for one.
 */
export function DocsSearchDialog(props: SharedProps) {
  const [tag, setTag] = useState<string | undefined>();
  const client = useMemo(() => fetchClient({ api: "/api/search", tag }), [tag]);
  const search = useDocsSearch({ client });

  return (
    <SearchDialog {...search} {...props}>
      <SearchDialogOverlay />
      <SearchDialogContent>
        <SearchDialogHeader>
          <SearchDialogIcon />
          <SearchDialogInput />
          <SearchDialogClose />
        </SearchDialogHeader>
        <SearchDialogFooter>
          <TagsList allowClear onTagChange={setTag} tag={tag}>
            {SEARCH_FILTERS.map((filter) => (
              <TagsListItem key={filter.value} value={filter.value}>
                {filter.name}
              </TagsListItem>
            ))}
          </TagsList>
        </SearchDialogFooter>
        <SearchDialogList />
      </SearchDialogContent>
    </SearchDialog>
  );
}
