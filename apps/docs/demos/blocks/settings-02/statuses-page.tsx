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
import { Badge } from "@keystoneui/react/badge";
import { Button } from "@keystoneui/react/button";
import { ColorPicker } from "@keystoneui/react/color-picker";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@keystoneui/react/dropdown-menu";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@keystoneui/react/field";
import { Input } from "@keystoneui/react/input";
import {
  Modal,
  ModalClose,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from "@keystoneui/react/modal";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@keystoneui/react/select";
import {
  SortableHandle,
  SortableItem,
  SortableList,
} from "@keystoneui/react/sortable-list";
import { TagGroup, TagGroupItem } from "@keystoneui/react/tag-group";
import { Ellipsis as EllipsisIcon, Plus as PlusIcon } from "lucide-react";
import { useState } from "react";

import {
  formatCount,
  SettingsPageHeader,
  SettingsRow,
  SettingsSection,
  settingsLabelId,
  settingsRowId,
} from "./settings-parts";
import { TagColorButton } from "./tags-page";
import {
  deleteStage,
  lostReasonError,
  STAGE_TYPES,
  type Stage,
  type StageType,
  stageDeleteError,
  stageNameError,
  stageTypeChangeError,
  stageTypeLabel,
} from "./workflow-model";

const TYPE_ITEMS = STAGE_TYPES.map((t) => ({ label: t.label, value: t.id }));

const plural = (n: number) =>
  `${formatCount(n)} ${n === 1 ? "record" : "records"}`;

export function StatusesPage({
  description,
  lostReasons,
  onLostReasonsChange,
  onStagesChange,
  stages,
}: {
  description: string;
  lostReasons: readonly string[];
  onLostReasonsChange: (reasons: string[]) => void;
  onStagesChange: (stages: Stage[]) => void;
  stages: readonly Stage[];
}) {
  const [editing, setEditing] = useState<Stage | "new" | null>(null);
  const [deleting, setDeleting] = useState<Stage | null>(null);
  const byId = new Map(stages.map((s) => [s.id, s]));

  return (
    <div className="flex flex-col gap-6">
      <SettingsPageHeader description={description} title="Statuses" />

      <section
        aria-labelledby="statuses-stages-title"
        className="flex scroll-mt-6 flex-col gap-3 rounded-sm outline-2 outline-transparent outline-offset-4 transition-[outline-color] duration-(--duration-slow) ease-(--ease-ks-out) data-highlighted:outline-ring/60"
        id={settingsRowId("statuses-stages")}
      >
        <div className="flex min-h-8 items-center justify-between gap-3">
          <h2 className="font-medium" id="statuses-stages-title">
            Stages{" "}
            <span className="text-muted-foreground tabular-nums">
              {stages.length}
            </span>
          </h2>
          <Button onClick={() => setEditing("new")} size="sm" variant="outline">
            <PlusIcon />
            New stage
          </Button>
        </div>
        <SortableList
          aria-labelledby="statuses-stages-title"
          className="rounded-xl border border-border-muted bg-card"
          getItemLabel={(id) => byId.get(id)?.name ?? id}
          onValueChange={(order) =>
            onStagesChange(
              order
                .map((id) => byId.get(id))
                .filter((s): s is Stage => s !== undefined)
            )
          }
          value={stages.map((s) => s.id)}
        >
          {stages.map((stage) => (
            <SortableItem
              className="flex items-center gap-3 border-border-muted not-last:border-b bg-card px-3 py-2.5 first:rounded-t-xl last:rounded-b-xl data-dragging:rounded-lg data-dragging:shadow-md"
              id={stage.id}
              key={stage.id}
            >
              <SortableHandle aria-label={`Reorder ${stage.name}`} />
              <TagColorButton
                color={stage.color}
                dimmed={false}
                name={stage.name}
                onChange={(color) =>
                  onStagesChange(
                    stages.map((s) => (s.id === stage.id ? { ...s, color } : s))
                  )
                }
              />
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <span className="truncate font-medium text-sm">
                  {stage.name}
                </span>
                {stage.type === "open" ? null : (
                  <Badge variant="secondary">
                    {stageTypeLabel(stage.type)}
                  </Badge>
                )}
              </div>
              {/* A floor, not a width: "12,345 records" is wider than the
                  6rem that lines up the usual counts. */}
              <span className="hidden min-w-24 whitespace-nowrap text-end text-muted-foreground text-sm tabular-nums sm:block">
                {plural(stage.count)}
              </span>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      aria-label={`More actions for ${stage.name}`}
                      size="icon-sm"
                      variant="ghost"
                    />
                  }
                >
                  <EllipsisIcon />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setEditing(stage)}>
                    Edit stage
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setDeleting(stage)}
                    variant="destructive"
                  >
                    Delete stage
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </SortableItem>
          ))}
        </SortableList>
        <p className="text-muted-foreground text-sm">
          Records move through the stages in this order, and boards show them as
          columns in it. Drag a handle, or focus it and press Space, then the
          arrow keys.
        </p>
      </section>

      <LostReasonsSection
        onChange={onLostReasonsChange}
        reasons={lostReasons}
      />

      <StageModal
        onClose={() => setEditing(null)}
        onSave={(saved) => {
          const exists = stages.some((s) => s.id === saved.id);
          onStagesChange(
            exists
              ? stages.map((s) => (s.id === saved.id ? saved : s))
              : [...stages, saved]
          );
          setEditing(null);
        }}
        stage={editing}
        stages={stages}
      />

      <DeleteStageDialog
        onClose={() => setDeleting(null)}
        onDelete={(moveTo) => {
          if (deleting) {
            onStagesChange(deleteStage(stages, deleting.id, moveTo));
          }
          setDeleting(null);
        }}
        stage={deleting}
        stages={stages}
      />
    </div>
  );
}

function LostReasonsSection({
  onChange,
  reasons,
}: {
  onChange: (reasons: string[]) => void;
  reasons: readonly string[];
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const add = () => {
    const problem = lostReasonError(text, reasons);
    if (problem) {
      setError(problem);
      return;
    }
    onChange([...reasons, text.trim()]);
    setText("");
    setError(null);
  };

  return (
    <SettingsSection
      description="Asked for when a record moves to a lost stage, so reports can say why."
      settingId="statuses-lost-reasons"
      title="Lost reasons"
    >
      <SettingsRow
        error={error ?? undefined}
        id="statuses-reasons"
        label="Reasons"
        stacked
      >
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            add();
          }}
        >
          <Input
            aria-invalid={error ? true : undefined}
            aria-label="Add a reason"
            onChange={(event) => {
              setText(event.target.value);
              setError(null);
            }}
            placeholder="Chose to build it themselves"
            size="sm"
            value={text}
          />
          <Button size="sm" type="submit" variant="outline">
            Add
          </Button>
        </form>
        {reasons.length > 0 ? (
          <TagGroup
            aria-labelledby={settingsLabelId("statuses-reasons")}
            onRemove={(value) => onChange(reasons.filter((r) => r !== value))}
          >
            {reasons.map((reason) => (
              <TagGroupItem key={reason} value={reason}>
                {reason}
              </TagGroupItem>
            ))}
          </TagGroup>
        ) : (
          <p className="text-muted-foreground text-sm">
            No reasons yet. Without any, a lost record does not ask why.
          </p>
        )}
      </SettingsRow>
    </SettingsSection>
  );
}

function StageModal({
  onClose,
  onSave,
  stage,
  stages,
}: {
  onClose: () => void;
  onSave: (stage: Stage) => void;
  stage: Stage | "new" | null;
  stages: readonly Stage[];
}) {
  const editing = stage !== null && stage !== "new" ? stage : null;
  return (
    <Modal
      onOpenChange={(open) => (open ? null : onClose())}
      open={stage !== null}
    >
      <ModalContent>
        {stage === null ? null : (
          // Keyed so each open starts from the stage it edits.
          <StageForm
            editing={editing}
            key={editing?.id ?? "new"}
            onSave={onSave}
            stages={stages}
          />
        )}
      </ModalContent>
    </Modal>
  );
}

function StageForm({
  editing,
  onSave,
  stages,
}: {
  editing: Stage | null;
  onSave: (stage: Stage) => void;
  stages: readonly Stage[];
}) {
  const [name, setName] = useState(editing?.name ?? "");
  const [color, setColor] = useState(editing?.color ?? "#38bdf8");
  const [type, setType] = useState<StageType>(editing?.type ?? "open");
  const [submitted, setSubmitted] = useState(false);
  const nameError = submitted
    ? stageNameError(name, stages, editing?.id)
    : null;
  const typeError = editing
    ? stageTypeChangeError(editing, type, stages)
    : null;

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (stageNameError(name, stages, editing?.id) || typeError) {
          setSubmitted(true);
          return;
        }
        onSave({
          color,
          count: editing?.count ?? 0,
          id:
            editing?.id ??
            `stage-${name.trim().toLowerCase().replaceAll(/\s+/g, "-")}`,
          name: name.trim(),
          type,
        });
      }}
    >
      <ModalHeader>
        <ModalTitle>
          {editing ? `Edit ${editing.name}` : "New stage"}
        </ModalTitle>
      </ModalHeader>
      <Field data-invalid={nameError ? true : undefined}>
        <FieldLabel htmlFor="stage-name">Name</FieldLabel>
        <Input
          aria-invalid={nameError ? true : undefined}
          id="stage-name"
          onChange={(event) => setName(event.target.value)}
          value={name}
        />
        {nameError ? <FieldError>{nameError}</FieldError> : null}
      </Field>
      <Field data-invalid={typeError ? true : undefined}>
        <FieldLabel id="stage-type-label">Type</FieldLabel>
        <Select
          items={TYPE_ITEMS}
          onValueChange={(value) => setType(value as StageType)}
          value={type}
        >
          <SelectTrigger
            aria-invalid={typeError ? true : undefined}
            aria-labelledby="stage-type-label"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STAGE_TYPES.map((t) => (
              <SelectItem className="h-auto py-1.5" key={t.id} value={t.id}>
                <span className="flex flex-col">
                  <span>{t.label}</span>
                  <span className="text-muted-foreground text-xs">
                    {t.description}
                  </span>
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {typeError ? (
          <FieldError>{typeError}</FieldError>
        ) : (
          <FieldDescription>
            Won and lost stages close a record; reports count them apart.
          </FieldDescription>
        )}
      </Field>
      <Field>
        <FieldLabel id="stage-color-label">Color</FieldLabel>
        <ColorPicker
          aria-labelledby="stage-color-label"
          onValueChange={setColor}
          value={color}
        />
      </Field>
      <ModalFooter>
        <ModalClose render={<Button variant="outline" />}>Cancel</ModalClose>
        <Button type="submit">{editing ? "Save stage" : "Create stage"}</Button>
      </ModalFooter>
    </form>
  );
}

/**
 * Deleting asks where the stage's records go; a stage that is the last of
 * its type cannot go at all, and the dialog says why.
 */
function DeleteStageDialog({
  onClose,
  onDelete,
  stage,
  stages,
}: {
  onClose: () => void;
  onDelete: (moveTo: string | null) => void;
  stage: Stage | null;
  stages: readonly Stage[];
}) {
  return (
    <AlertDialog
      onOpenChange={(open) => (open ? null : onClose())}
      open={stage !== null}
    >
      <AlertDialogContent>
        {stage ? (
          <DeleteStageBody
            key={stage.id}
            onDelete={onDelete}
            stage={stage}
            stages={stages}
          />
        ) : null}
      </AlertDialogContent>
    </AlertDialog>
  );
}

function DeleteStageBody({
  onDelete,
  stage,
  stages,
}: {
  onDelete: (moveTo: string | null) => void;
  stage: Stage;
  stages: readonly Stage[];
}) {
  const blocked = stageDeleteError(stage, stages);
  const others = stages.filter((s) => s.id !== stage.id);
  const [moveTo, setMoveTo] = useState(
    others.find((s) => s.type === stage.type)?.id ?? others[0]?.id ?? ""
  );
  const items = others.map((s) => ({ label: s.name, value: s.id }));

  if (blocked) {
    return (
      <>
        <AlertDialogHeader>
          <AlertDialogTitle>{stage.name} can't be deleted</AlertDialogTitle>
          <AlertDialogDescription>{blocked}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Close</AlertDialogCancel>
        </AlertDialogFooter>
      </>
    );
  }

  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>Delete {stage.name}?</AlertDialogTitle>
        <AlertDialogDescription>
          {stage.count > 0
            ? `Its ${plural(stage.count)} move to the stage you choose.`
            : "No records are at this stage, so nothing else changes."}
        </AlertDialogDescription>
      </AlertDialogHeader>
      {stage.count > 0 ? (
        <Field>
          <FieldLabel id="stage-move-label">Move records to</FieldLabel>
          <Select
            items={items}
            onValueChange={(value) => setMoveTo(String(value))}
            value={moveTo}
          >
            <SelectTrigger aria-labelledby="stage-move-label">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {others.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      ) : null}
      <AlertDialogFooter>
        <AlertDialogCancel>Cancel</AlertDialogCancel>
        <AlertDialogAction
          onClick={() => onDelete(stage.count > 0 ? moveTo : null)}
          variant="destructive"
        >
          Delete stage
        </AlertDialogAction>
      </AlertDialogFooter>
    </>
  );
}
