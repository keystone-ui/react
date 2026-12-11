# Block and registry notes

One file per user-visible change to a block or a registry item (a theme, a font, a kit). Packages use changesets instead; this folder is for what `npx shadcn add` installs.

```md
**admin-01: Copy IDs says when the copy fails**

When the browser refuses the clipboard, the button shows "Copy failed" for 1.5 seconds and the bar announces it.
```

`scripts/sync-unreleased.mjs` lists the notes on the docs changelog under "Blocks and registry", and the pre-commit hook re-syncs when one is committed. They ship with the next `@keystoneui/react` release, when `pnpm version-packages` moves them to `released/`. Name each block, because a fix reaches an installed block only when it is added again. Keep the bold first line under 100 characters, because it becomes the entry's heading, and follow the prose rules in `apps/docs/WRITING.md`; `apps/docs/tests/changeset-prose.test.ts` checks both.
