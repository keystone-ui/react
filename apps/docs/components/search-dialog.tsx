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
 *
 * On a short screen (a phone held sideways, or Android with the keyboard
 * up, which `interactive-widget=resizes-content` makes shrink `dvh`) the
 * dialog stays on screen. Fumadocs centers it from md up at
 * `top: calc(50% - 250px)`, which put its field 55px above the top of an
 * 844x390 phone, and its results list is 460px tall at most, which ran past
 * the bottom of any screen under about 600px. Here the top keeps 1rem, the
 * dialog stops 1rem short of the bottom, and past that the dialog scrolls
 * with the field pinned. The list keeps its own height (the height of its
 * rows), so the dialog scrolls rather than squeezing it. Under 40rem of
 * height the list drops its 460px cap, so the dialog is the only scroller
 * instead of a list scrolling inside a dialog that scrolls.
 *
 * No motion: like the library's command palette, a Cmd+K surface opens and
 * closes at once (the panel's animation is turned off in app/global.css,
 * the overlay keeps a short fade), and the results take their height at
 * once instead of tweening it on every keystroke.
 */
const CONTENT =
  "max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain md:top-[max(1rem,calc(50%-250px))] md:max-h-[calc(100dvh-max(1rem,calc(50dvh-250px))-1rem)] [@media(max-height:40rem)]:[&_#fd-search-list]:max-h-none";
// Opaque and above the rows, so results scroll under it.
const HEADER = "sticky top-0 z-10 bg-fd-popover print:static";
// Replaces Fumadocs' `transition-[height]` on the results.
const LIST = "transition-none";

/**
 * Enter opens the highlighted result, so the keyboard's return key says
 * "go". Searches are for component and prop names, which autocorrect and
 * autocapitalize would mangle.
 */
const INPUT_PROPS = {
  autoCapitalize: "none",
  autoCorrect: "off",
  enterKeyHint: "go",
  spellCheck: false,
} as const;

export function DocsSearchDialog(props: SharedProps) {
  const [tag, setTag] = useState<string | undefined>();
  const client = useMemo(() => fetchClient({ api: "/api/search", tag }), [tag]);
  const search = useDocsSearch({ client });

  return (
    <SearchDialog {...search} {...props}>
      <SearchDialogOverlay />
      <SearchDialogContent className={CONTENT}>
        <SearchDialogHeader className={HEADER}>
          <SearchDialogIcon />
          <SearchDialogInput {...INPUT_PROPS} />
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
        <SearchDialogList className={LIST} />
      </SearchDialogContent>
    </SearchDialog>
  );
}
