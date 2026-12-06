"use client";

// Adapted from shadcn/ui's AI Elements File Tree (MIT). Keystone changes:
// the tree follows the WAI-ARIA tree pattern (one tab stop, arrow keys,
// Home and End, levels and positions), folders open on Keystone's
// Collapsible, and each file says how it changed in words as well as color.

import { Collapsible, CollapsibleContent } from "@keystoneui/react/collapsible";
import { cn } from "@keystoneui/react/utils";
import { ChevronRight, File, Folder, FolderOpen } from "lucide-react";
import { type KeyboardEvent, useId, useMemo, useRef, useState } from "react";

type FileChange = "added" | "modified" | "deleted";

type FileNode =
  | { change: FileChange; name: string; path: string; type: "file" }
  | { children: FileNode[]; name: string; path: string; type: "folder" };

interface Row {
  level: number;
  node: FileNode;
  parent: string | null;
}

const CHANGE_TEXT: Record<FileChange, string> = {
  added: "text-(--success-text,var(--success))",
  modified: "text-(--warning-text,var(--warning))",
  deleted: "text-destructive",
};

// The copy is English, so counts are too: "1,284 added" everywhere.
const countFormat = new Intl.NumberFormat("en");

/**
 * How many characters at the end of a name stay in view when the row is
 * too narrow: the extension and what comes just before it, where names in
 * one folder usually differ ("-v2", ".test.tsx").
 */
const NAME_TAIL = 10;

/**
 * A file or folder name that gives way from its middle, keeping its end
 * (the extension, the last folder) in view. Its `title` is the full path.
 *
 * In a tree narrower than 14em of its own text (a phone at large text
 * sizes), even the end no longer fits beside the icons, and a cut name
 * cannot be read on a touch screen, which never shows a `title`. There the
 * name wraps instead, whole, and its row grows a line.
 */
function NodeName({
  className,
  id,
  name,
  path,
}: {
  className?: string;
  id?: string;
  name: string;
  path: string;
}) {
  const chars = Array.from(name);
  if (chars.length <= NAME_TAIL + 2) {
    return (
      <span
        className={cn(
          "@max-[14em]/tree:wrap-anywhere min-w-0 @max-[14em]/tree:overflow-visible truncate @max-[14em]/tree:whitespace-normal",
          className
        )}
        id={id}
        title={path}
      >
        {name}
      </span>
    );
  }
  // The start gives way first, down to room for its ellipsis (1em); the
  // end is cut only when the row is narrower than the end itself.
  // `whitespace-pre` keeps a space at the cut. Assistive tech reads the
  // whole name once, not the two halves as two words. In a narrow tree the
  // halves run on as one wrapping line.
  return (
    <span
      className={cn(
        "@max-[14em]/tree:wrap-anywhere @max-[14em]/tree:block flex min-w-0",
        className
      )}
      dir="auto"
      id={id}
      title={path}
    >
      <span className="sr-only">{name}</span>
      <span
        aria-hidden="true"
        className="@max-[14em]/tree:inline min-w-[min(1em,100%)] @max-[14em]/tree:overflow-visible truncate whitespace-pre @max-[14em]/tree:whitespace-pre-wrap"
      >
        {chars.slice(0, -NAME_TAIL).join("")}
      </span>
      <span
        aria-hidden="true"
        className="@max-[14em]/tree:inline @max-[14em]/tree:max-w-none max-w-[max(0px,calc(100%-1em))] shrink-0 @max-[14em]/tree:overflow-visible truncate whitespace-pre @max-[14em]/tree:whitespace-pre-wrap"
      >
        {chars.slice(-NAME_TAIL).join("")}
      </span>
    </span>
  );
}

/**
 * Folders that hold only one folder merge into one row, "packages/ui/src",
 * as code editors show them, so a deep path does not indent its files out
 * of the row.
 */
function compactFolders(nodes: FileNode[]): FileNode[] {
  return nodes.map((node) => {
    if (node.type !== "folder") {
      return node;
    }
    let folder = node;
    let name = node.name;
    while (
      folder.children.length === 1 &&
      folder.children[0].type === "folder"
    ) {
      folder = folder.children[0];
      name = `${name}/${folder.name}`;
    }
    return { ...folder, children: compactFolders(folder.children), name };
  });
}

/** The rows a reader can reach right now: closed folders hide their files. */
function visibleRows(
  nodes: FileNode[],
  expanded: Set<string>,
  level = 1,
  parent: string | null = null
): Row[] {
  return nodes.flatMap((node) => {
    const row = { level, node, parent };
    if (node.type === "folder" && expanded.has(node.path)) {
      return [
        row,
        ...visibleRows(node.children, expanded, level + 1, node.path),
      ];
    }
    return [row];
  });
}

function allRows(nodes: FileNode[]) {
  const folders = (list: FileNode[]): FileNode[] =>
    list.flatMap((node) =>
      node.type === "folder" ? [node, ...folders(node.children)] : [node]
    );
  return visibleRows(nodes, new Set(folders(nodes).map((node) => node.path)));
}

function countChanges(nodes: FileNode[]) {
  const counts: Record<FileChange, number> = {
    added: 0,
    modified: 0,
    deleted: 0,
  };
  for (const row of allRows(nodes)) {
    if (row.node.type === "file") {
      counts[row.node.change] += 1;
    }
  }
  return counts;
}

type TreeAction =
  | { path: string | undefined; type: "focus" }
  | { open: boolean; path: string; type: "open" }
  | { path: string; type: "select" };

/** Right and Left swap in a right-to-left tree. */
const FLIPPED_KEYS: Record<string, string> = {
  ArrowLeft: "ArrowRight",
  ArrowRight: "ArrowLeft",
};

/** What a key does on a row, following the WAI-ARIA tree view pattern. */
function treeAction(
  key: string,
  row: Row,
  rows: Row[],
  expanded: Set<string>
): TreeAction | null {
  const path = row.node.path;
  const index = rows.findIndex((r) => r.node.path === path);
  const isFolder = row.node.type === "folder";
  const isOpen = isFolder && expanded.has(path);
  const next = rows[index + 1];
  switch (key) {
    case "ArrowDown":
      return { path: next?.node.path, type: "focus" };
    case "ArrowUp":
      return { path: rows[index - 1]?.node.path, type: "focus" };
    case "Home":
      return { path: rows[0]?.node.path, type: "focus" };
    case "End":
      return { path: rows.at(-1)?.node.path, type: "focus" };
    case "ArrowRight":
      // A closed folder opens; an open one moves to its first child.
      if (isFolder && !isOpen) {
        return { open: true, path, type: "open" };
      }
      return {
        path: next?.parent === path ? next.node.path : undefined,
        type: "focus",
      };
    case "ArrowLeft":
      // An open folder closes; anything else moves to its folder.
      if (isOpen) {
        return { open: false, path, type: "open" };
      }
      return { path: row.parent ?? undefined, type: "focus" };
    case "Enter":
    case " ":
      return isFolder
        ? { open: !isOpen, path, type: "open" }
        : { path, type: "select" };
    default:
      return null;
  }
}

// A row is one line of 32px. When the name would get narrower than 6em,
// the change word drops under it, as it does at 200% text on a phone.
const ROW = cn(
  "flex min-h-8 w-full min-w-0 cursor-pointer touch-manipulation select-none flex-wrap items-center gap-x-1.5 rounded-md px-2 py-1 text-sm",
  "transition-[background-color,color] duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))",
  // `active:` is the press on a phone, which never hovers.
  "hover:bg-muted active:bg-muted aria-selected:bg-accent aria-selected:text-accent-foreground",
  "focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:-outline-offset-2",
  "[&_svg]:size-4 [&_svg]:shrink-0"
);

interface TreeContext {
  expanded: Set<string>;
  onKeyDown: (event: KeyboardEvent<HTMLElement>, row: Row) => void;
  register: (path: string) => (element: HTMLElement | null) => void;
  select: (path: string) => void;
  selected: string | null;
  tabbable: string | null;
  toggle: (path: string) => void;
}

function FileTreeNode({
  context,
  index,
  node,
  parent,
  level,
  siblings,
}: {
  context: TreeContext;
  index: number;
  level: number;
  node: FileNode;
  parent: string | null;
  siblings: number;
}) {
  const nameId = useId();
  const groupId = useId();
  const row = { level, node, parent };
  const position = {
    "aria-level": level,
    "aria-posinset": index + 1,
    "aria-setsize": siblings,
  };

  if (node.type === "file") {
    return (
      <div
        {...position}
        aria-selected={context.selected === node.path}
        className={ROW}
        data-path={node.path}
        onClick={() => context.select(node.path)}
        onKeyDown={(event) => context.onKeyDown(event, row)}
        ref={context.register(node.path)}
        role="treeitem"
        tabIndex={context.tabbable === node.path ? 0 : -1}
      >
        <span aria-hidden="true" className="size-4 shrink-0" />
        <File aria-hidden="true" className="text-muted-foreground" />
        <NodeName
          className={cn(
            "grow basis-[6em]",
            node.change === "deleted" && "text-muted-foreground line-through"
          )}
          name={node.name}
          path={node.path}
        />
        <span
          className={cn(
            "ms-auto shrink-0 ps-2 text-xs",
            CHANGE_TEXT[node.change]
          )}
        >
          {node.change}
        </span>
      </div>
    );
  }

  const open = context.expanded.has(node.path);
  return (
    <Collapsible open={open}>
      <div
        {...position}
        aria-expanded={open}
        aria-labelledby={nameId}
        aria-owns={groupId}
        className={cn(ROW, "group/folder")}
        data-path={node.path}
        onClick={() => context.toggle(node.path)}
        onKeyDown={(event) => context.onKeyDown(event, row)}
        ref={context.register(node.path)}
        role="treeitem"
        tabIndex={context.tabbable === node.path ? 0 : -1}
      >
        <ChevronRight
          aria-hidden="true"
          className="text-muted-foreground transition-[rotate] duration-(--duration-base,180ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1)) group-aria-expanded/folder:rotate-90 group-data-instant/tree:transition-none rtl:not-group-aria-expanded/folder:rotate-180"
        />
        {open ? (
          <FolderOpen aria-hidden="true" className="text-muted-foreground" />
        ) : (
          <Folder aria-hidden="true" className="text-muted-foreground" />
        )}
        <NodeName id={nameId} name={node.name} path={node.path} />
      </div>
      <CollapsibleContent
        className="group-data-instant/tree:transition-none"
        id={groupId}
        role="group"
      >
        {/* Each level indents 1rem, or 8% of the width when that is less,
            so deep folders at 200% text keep room for their names. */}
        <div className="ms-[min(1rem,8%)] border-s ps-[min(0.25rem,2%)]">
          {node.children.map((child, childIndex) => (
            <FileTreeNode
              context={context}
              index={childIndex}
              key={child.path}
              level={level + 1}
              node={child}
              parent={node.path}
              siblings={node.children.length}
            />
          ))}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

/**
 * The files the agent changed, as a folder tree. Folders open and close;
 * each file says whether it was added, modified or deleted. The tree is one
 * tab stop: the arrow keys move between rows and open and close folders,
 * Home and End jump to the first and last row, and Enter or Space selects
 * a file. A folder that holds only one folder shares its row.
 */
function FileTree({
  files: changedFiles,
  label = "Changed files",
  onSelect,
}: {
  files: FileNode[];
  label?: string;
  onSelect?: (path: string) => void;
}) {
  const files = useMemo(() => compactFolders(changedFiles), [changedFiles]);
  const labelId = useId();
  const [expanded, setExpanded] = useState(
    () =>
      new Set(
        allRows(files)
          .filter((row) => row.node.type === "folder")
          .map((row) => row.node.path)
      )
  );
  const [selected, setSelected] = useState<string | null>(null);
  const [active, setActive] = useState<string | null>(null);
  // A folder opened or closed from the keyboard does it at once: arrowing
  // through a tree repeats the action, and the next key should not wait on
  // the last one's motion. A click keeps the slide.
  const [instant, setInstant] = useState(false);
  const elements = useRef(new Map<string, HTMLElement>());

  const rows = visibleRows(files, expanded);
  const parents = new Map(
    allRows(files).map((row) => [row.node.path, row.parent])
  );
  // The one row in the tab order: the last one focused, or its nearest
  // open folder if that row is now hidden, or else the first row.
  let tabbable = active;
  while (tabbable && !rows.some((row) => row.node.path === tabbable)) {
    tabbable = parents.get(tabbable) ?? null;
  }
  tabbable ??= rows[0]?.node.path ?? null;

  const focus = (path: string | undefined) => {
    if (path) {
      setActive(path);
      elements.current.get(path)?.focus();
    }
  };
  const setOpen = (path: string, isOpen: boolean) =>
    setExpanded((current) => {
      const next = new Set(current);
      next.delete(path);
      return isOpen ? next.add(path) : next;
    });
  const select = (path: string) => {
    setActive(path);
    setSelected(path);
    onSelect?.(path);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>, row: Row) => {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const action = treeAction(
      (rtl && FLIPPED_KEYS[event.key]) || event.key,
      row,
      rows,
      expanded
    );
    if (!action) {
      return;
    }
    event.preventDefault();
    if (action.type === "focus") {
      focus(action.path);
    } else if (action.type === "open") {
      setInstant(true);
      setOpen(action.path, action.open);
    } else {
      select(action.path);
    }
  };

  const context: TreeContext = {
    expanded,
    onKeyDown,
    register: (path) => (element) => {
      if (element) {
        elements.current.set(path, element);
      } else {
        elements.current.delete(path);
      }
    },
    select,
    selected,
    tabbable,
    toggle: (path) => {
      setInstant(false);
      setActive(path);
      setOpen(path, !expanded.has(path));
    },
  };
  const counts = countChanges(files);

  return (
    <div className="flex w-full min-w-0 flex-col gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-2">
        <span className="font-medium text-sm" id={labelId}>
          {label}
        </span>
        <span className="flex flex-wrap gap-x-2 text-xs">
          {(Object.keys(counts) as FileChange[])
            .filter((change) => counts[change] > 0)
            .map((change) => (
              <span className={CHANGE_TEXT[change]} key={change}>
                {countFormat.format(counts[change])} {change}
              </span>
            ))}
        </span>
      </div>
      {files.length === 0 ? (
        <p className="px-2 text-muted-foreground text-sm">No changed files</p>
      ) : (
        // A size container in its rows' text size, so a name can tell when
        // the tree is too narrow for that text (see `NodeName`).
        <div
          aria-labelledby={labelId}
          className="group/tree @container/tree flex flex-col text-sm"
          data-instant={instant || undefined}
          role="tree"
        >
          {files.map((node, index) => (
            <FileTreeNode
              context={context}
              index={index}
              key={node.path}
              level={1}
              node={node}
              parent={null}
              siblings={files.length}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function FileTree01({ files }: { files?: FileNode[] }) {
  // `files` replaces the sample, for the stories' worst-case tests.
  const sample: FileNode[] = [
    {
      children: [
        {
          children: [
            {
              change: "added",
              name: "page.tsx",
              path: "app/settings/page.tsx",
              type: "file",
            },
            {
              change: "added",
              name: "actions.ts",
              path: "app/settings/actions.ts",
              type: "file",
            },
          ],
          name: "settings",
          path: "app/settings",
          type: "folder",
        },
        {
          change: "modified",
          name: "layout.tsx",
          path: "app/layout.tsx",
          type: "file",
        },
      ],
      name: "app",
      path: "app",
      type: "folder",
    },
    {
      children: [
        {
          change: "added",
          name: "settings-form.tsx",
          path: "components/settings-form.tsx",
          type: "file",
        },
        {
          change: "modified",
          name: "nav.tsx",
          path: "components/nav.tsx",
          type: "file",
        },
      ],
      name: "components",
      path: "components",
      type: "folder",
    },
    {
      children: [
        {
          change: "deleted",
          name: "legacy-session.ts",
          path: "lib/legacy-session.ts",
          type: "file",
        },
      ],
      name: "lib",
      path: "lib",
      type: "folder",
    },
    {
      change: "modified",
      name: "package.json",
      path: "package.json",
      type: "file",
    },
  ];
  return (
    <div className="mx-auto w-full max-w-xs p-4">
      <div className="rounded-lg border p-2">
        <FileTree files={files ?? sample} />
      </div>
    </div>
  );
}
