"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@keystoneui/react/alert-dialog";
import { Badge, BadgeDot } from "@keystoneui/react/badge";
import { Button } from "@keystoneui/react/button";
import { ColorPicker } from "@keystoneui/react/color-picker";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@keystoneui/react/dropdown-menu";
import { Field, FieldError, FieldLabel } from "@keystoneui/react/field";
import { Input } from "@keystoneui/react/input";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
} from "@keystoneui/react/item";
import {
  Modal,
  ModalClose,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from "@keystoneui/react/modal";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@keystoneui/react/popover";
import { cn } from "@keystoneui/react/utils";
import {
  Ellipsis as EllipsisIcon,
  Eye as EyeIcon,
  EyeOff as EyeOffIcon,
  Plus as PlusIcon,
} from "lucide-react";
import { Fragment, useState } from "react";

import {
  formatCount,
  SettingsPageHeader,
  settingsRowId,
} from "./settings-parts";
import { type Tag, tagNameError } from "./workspace-model";

/** BadgeDot reads its fill from --badge-dot. */
const dotStyle = (color: string) =>
  ({ "--badge-dot": color }) as React.CSSProperties;

const plural = (n: number) =>
  `${formatCount(n)} ${n === 1 ? "record" : "records"}`;

export function TagsPage({
  description,
  onChange,
  tags,
}: {
  description: string;
  onChange: (tags: Tag[]) => void;
  tags: readonly Tag[];
}) {
  const [editing, setEditing] = useState<Tag | "new" | null>(null);
  const [deleting, setDeleting] = useState<Tag | null>(null);
  const sorted = [...tags].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="flex flex-col gap-6">
      <SettingsPageHeader description={description} title="Tags" />

      <section
        aria-labelledby="tags-list-title"
        className="flex scroll-mt-6 flex-col gap-3 rounded-sm outline-2 outline-transparent outline-offset-4 transition-[outline-color] duration-(--duration-slow) ease-(--ease-ks-out) data-highlighted:outline-ring/60"
        id={settingsRowId("tags-list")}
      >
        <div className="flex min-h-8 items-center justify-between gap-3">
          <h2 className="font-medium" id="tags-list-title">
            Tags{" "}
            <span className="text-muted-foreground tabular-nums">
              {tags.length}
            </span>
          </h2>
          <Button onClick={() => setEditing("new")} size="sm" variant="outline">
            <PlusIcon />
            New tag
          </Button>
        </div>

        <ItemGroup className="rounded-xl border-border-muted bg-card">
          {sorted.map((tag, index) => (
            <Fragment key={tag.id}>
              {index > 0 ? <ItemSeparator /> : null}
              <Item role="listitem">
                <ItemMedia>
                  <TagColorButton
                    color={tag.color}
                    dimmed={tag.hidden}
                    name={tag.name}
                    onChange={(color) =>
                      onChange(
                        tags.map((t) => (t.id === tag.id ? { ...t, color } : t))
                      )
                    }
                  />
                </ItemMedia>
                <ItemContent>
                  <ItemTitle
                    className={cn(tag.hidden && "text-muted-foreground")}
                  >
                    {tag.name}
                    {tag.hidden ? (
                      <Badge variant="secondary">Hidden</Badge>
                    ) : null}
                  </ItemTitle>
                </ItemContent>
                <ItemActions>
                  <Badge className="hidden sm:inline-flex" variant="outline">
                    <BadgeDot style={dotStyle(tag.color)} />
                    {tag.name}
                  </Badge>
                  {/* A floor, not a width: "12,345 records" is wider than
                      the 6rem that lines up the usual counts. */}
                  <span className="min-w-24 whitespace-nowrap text-end text-muted-foreground text-sm tabular-nums">
                    {plural(tag.count)}
                  </span>
                  <Button
                    aria-label={
                      tag.hidden ? `Show ${tag.name}` : `Hide ${tag.name}`
                    }
                    aria-pressed={tag.hidden}
                    onClick={() =>
                      onChange(
                        tags.map((t) =>
                          t.id === tag.id ? { ...t, hidden: !t.hidden } : t
                        )
                      )
                    }
                    size="icon-sm"
                    variant="ghost"
                  >
                    {tag.hidden ? <EyeOffIcon /> : <EyeIcon />}
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          aria-label={`More actions for ${tag.name}`}
                          size="icon-sm"
                          variant="ghost"
                        />
                      }
                    >
                      <EllipsisIcon />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setEditing(tag)}>
                        Rename or recolor
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => setDeleting(tag)}
                        variant="destructive"
                      >
                        Delete tag
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </ItemActions>
              </Item>
            </Fragment>
          ))}
        </ItemGroup>
      </section>

      <TagModal
        onClose={() => setEditing(null)}
        onSave={(saved) => {
          const exists = tags.some((t) => t.id === saved.id);
          onChange(
            exists
              ? tags.map((t) => (t.id === saved.id ? saved : t))
              : [...tags, saved]
          );
          setEditing(null);
        }}
        tag={editing}
        tags={tags}
      />

      <AlertDialog
        onOpenChange={(open) => (open ? null : setDeleting(null))}
        open={deleting !== null}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting && deleting.count > 0
                ? `It comes off ${plural(deleting.count)}. The records stay. To keep it on them without showing it, hide it instead.`
                : "No records carry it, so nothing else changes."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                onChange(tags.filter((t) => t.id !== deleting?.id));
                setDeleting(null);
              }}
              variant="destructive"
            >
              Delete tag
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/** One dialog for a new tag and for renaming or recolouring one. */
function TagModal({
  onClose,
  onSave,
  tag,
  tags,
}: {
  onClose: () => void;
  onSave: (tag: Tag) => void;
  tag: Tag | "new" | null;
  tags: readonly Tag[];
}) {
  const editing = tag !== null && tag !== "new" ? tag : null;
  return (
    <Modal
      onOpenChange={(open) => (open ? null : onClose())}
      open={tag !== null}
    >
      <ModalContent>
        {tag === null ? null : (
          // Keyed so each open starts from the tag it edits.
          <TagForm
            editing={editing}
            key={editing?.id ?? "new"}
            onSave={onSave}
            tags={tags}
          />
        )}
      </ModalContent>
    </Modal>
  );
}

function TagForm({
  editing,
  onSave,
  tags,
}: {
  editing: Tag | null;
  onSave: (tag: Tag) => void;
  tags: readonly Tag[];
}) {
  const [name, setName] = useState(editing?.name ?? "");
  const [color, setColor] = useState(editing?.color ?? "#38bdf8");
  const [submitted, setSubmitted] = useState(false);
  const error = submitted ? tagNameError(name, tags, editing?.id) : null;

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (tagNameError(name, tags, editing?.id)) {
          setSubmitted(true);
          return;
        }
        onSave({
          color,
          count: editing?.count ?? 0,
          hidden: editing?.hidden ?? false,
          id: editing?.id ?? `tag-${name.trim().toLowerCase()}`,
          name: name.trim(),
        });
      }}
    >
      <ModalHeader>
        <ModalTitle>{editing ? `Edit ${editing.name}` : "New tag"}</ModalTitle>
      </ModalHeader>
      <Field data-invalid={error ? true : undefined}>
        <FieldLabel htmlFor="tag-name">Name</FieldLabel>
        <Input
          aria-invalid={error ? true : undefined}
          id="tag-name"
          onChange={(event) => setName(event.target.value)}
          value={name}
        />
        {error ? <FieldError>{error}</FieldError> : null}
      </Field>
      <Field>
        <FieldLabel id="tag-color-label">Color</FieldLabel>
        <ColorPicker
          aria-labelledby="tag-color-label"
          onValueChange={setColor}
          value={color}
        />
      </Field>
      <div className="flex items-center gap-2 text-muted-foreground text-sm">
        Preview
        <Badge variant="outline">
          <BadgeDot style={dotStyle(color)} />
          {name.trim() || "Tag name"}
        </Badge>
      </div>
      <ModalFooter>
        <ModalClose render={<Button variant="outline" />}>Cancel</ModalClose>
        <Button type="submit">{editing ? "Save tag" : "Create tag"}</Button>
      </ModalFooter>
    </form>
  );
}

/**
 * The tag's color as a soft tile; it opens the picker, and a change applies
 * at once, as a label editor's color dot does.
 */
export function TagColorButton({
  color,
  dimmed,
  name,
  onChange,
}: {
  color: string;
  dimmed: boolean;
  name: string;
  onChange: (color: string) => void;
}) {
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            aria-label={`Change color of ${name}`}
            className="bg-muted hover:bg-accent active:bg-accent"
            size="icon-sm"
            variant="ghost"
          />
        }
      >
        <span
          className={cn("size-2.5 rounded-full", dimmed && "opacity-40")}
          style={{ backgroundColor: color }}
        />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-fit p-2">
        <ColorPicker
          aria-label={`Color of ${name}`}
          onValueChange={onChange}
          value={color}
        />
      </PopoverContent>
    </Popover>
  );
}
