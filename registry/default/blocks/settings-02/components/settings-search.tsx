"use client";

import { useRef, useState } from "react";
import { SETTINGS_PAGES, searchSettings } from "@/components/settings-index";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

/**
 * Search across every setting, not just the pages. The ranking lives in
 * `searchSettings`, so cmdk's own filter is off; with an empty query the
 * dialog lists the pages instead.
 */
export function SettingsSearch({
  onNavigate,
  onOpenChange,
  open,
}: {
  onNavigate: (target: string) => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
}) {
  const [query, setQuery] = useState("");
  const groups = searchSettings(query);
  const searching = query.trim().length > 0;

  // Navigate once the dialog has finished closing: it hands focus back to
  // whatever opened it, which would otherwise undo the focus the shell moves
  // onto the setting.
  const pending = useRef<string | null>(null);
  const go = (target: string) => {
    pending.current = target;
    onOpenChange(false);
  };

  return (
    <CommandDialog
      description="Find any setting by name and jump straight to it."
      onOpenChange={onOpenChange}
      onOpenChangeComplete={(next) => {
        if (next) {
          return;
        }
        setQuery("");
        const target = pending.current;
        pending.current = null;
        if (target) {
          onNavigate(target);
        }
      }}
      open={open}
      title="Search settings"
    >
      <Command shouldFilter={false}>
        <CommandInput
          onValueChange={setQuery}
          placeholder="Search settings"
          value={query}
        />
        <CommandList>
          {searching ? (
            <>
              <CommandEmpty>No settings match “{query.trim()}”.</CommandEmpty>
              {groups.map((group) => (
                <CommandGroup heading={group.page.title} key={group.page.id}>
                  {group.entries.map((entry) => (
                    <CommandItem
                      key={entry.id}
                      onSelect={() => go(entry.id)}
                      value={entry.id}
                    >
                      {entry.label}
                    </CommandItem>
                  ))}
                </CommandGroup>
              ))}
            </>
          ) : (
            <CommandGroup heading="Pages">
              {SETTINGS_PAGES.map((page) => {
                const Icon = page.icon;
                return (
                  <CommandItem
                    key={page.id}
                    onSelect={() => go(page.id)}
                    value={page.id}
                  >
                    <Icon />
                    {page.title}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          )}
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
