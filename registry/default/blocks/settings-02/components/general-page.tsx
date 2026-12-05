"use client";

import { type ChangeEvent, useState } from "react";
import { CURRENCIES, MONTHS, TAKEN_SLUGS } from "@/components/mock-settings";
import {
  DangerRow,
  DangerZone,
  SettingsPageHeader,
  SettingsRow,
  SettingsSection,
  UnsavedChangesBar,
} from "@/components/settings-parts";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { IconPicker, IconPickerValue } from "@/components/ui/icon-picker";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  changedKeys,
  confirmationMatches,
  type Member,
  slugify,
  type WorkspaceDetails,
  workspaceErrors,
} from "@/components/workspace-model";

const GENERAL_FORM_ID = "settings-general-form";
const URL_PREFIX = "keystoneui.app/";

export function GeneralPage({
  currentMemberId,
  description,
  icon,
  members,
  onIconChange,
  onSave,
  onTransfer,
  saved,
}: {
  currentMemberId: string;
  description: string;
  icon: string | null;
  members: readonly Member[];
  onIconChange: (icon: string | null) => void;
  onSave: (details: WorkspaceDetails) => void;
  onTransfer: (memberId: string) => void;
  saved: WorkspaceDetails;
}) {
  const [draft, setDraft] = useState(saved);
  const [submitted, setSubmitted] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const errors = submitted ? workspaceErrors(draft, TAKEN_SLUGS) : {};
  const dirty = changedKeys(saved, draft).length > 0;
  const isOwner =
    members.find((m) => m.id === currentMemberId)?.role === "owner";

  const set = (key: keyof WorkspaceDetails, value: string) => {
    setAnnouncement("");
    setDraft((prev) => ({ ...prev, [key]: value }));
  };
  const text = (key: "name" | "slug") => ({
    "aria-invalid": Boolean(errors[key]) || undefined,
    onChange: (event: ChangeEvent<HTMLInputElement>) =>
      set(key, event.target.value),
    value: draft[key],
  });

  return (
    <div className="flex flex-col gap-6">
      <SettingsPageHeader description={description} title="General" />

      <form
        id={GENERAL_FORM_ID}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (Object.keys(workspaceErrors(draft, TAKEN_SLUGS)).length > 0) {
            setSubmitted(true);
            return;
          }
          const clean = {
            currency: draft.currency,
            fiscalYearStart: draft.fiscalYearStart,
            name: draft.name.trim(),
            slug: draft.slug.trim(),
          };
          onSave(clean);
          setDraft(clean);
          setSubmitted(false);
          setAnnouncement("Workspace saved.");
        }}
      >
        <SettingsSection
          description="Everyone in the workspace sees these."
          title="Workspace"
        >
          <SettingsRow
            error={errors.name}
            htmlFor="general-name-input"
            id="general-name"
            label="Workspace name"
          >
            <Input
              autoComplete="organization"
              id="general-name-input"
              size="sm"
              {...text("name")}
            />
          </SettingsRow>
          <SettingsRow
            description={
              draft.slug === saved.slug
                ? "Changing it breaks links people have saved."
                : `Old links to ${URL_PREFIX}${saved.slug} stop working once you save.`
            }
            error={errors.slug}
            htmlFor="general-url-input"
            id="general-url"
            label="Workspace URL"
          >
            <InputGroup size="sm">
              <InputGroupAddon>
                <InputGroupText>{URL_PREFIX}</InputGroupText>
              </InputGroupAddon>
              <InputGroupInput
                autoCapitalize="off"
                autoComplete="off"
                id="general-url-input"
                onBlur={(event) => {
                  // Tidy a pasted name ("Acme Labs") into an address on blur,
                  // never while typing, which would fight the cursor.
                  const tidy = slugify(event.target.value);
                  if (tidy && tidy !== event.target.value) {
                    set("slug", tidy);
                  }
                }}
                spellCheck={false}
                {...text("slug")}
              />
            </InputGroup>
          </SettingsRow>
          <SettingsRow
            description="Shown in the sidebar and in invitations."
            id="general-icon"
            label="Workspace icon"
          >
            <WorkspaceIconPicker icon={icon} onChange={onIconChange} />
          </SettingsRow>
          <SettingsRow
            description="New deals and invoices start in this currency."
            htmlFor="general-currency-input"
            id="general-currency"
            label="Default currency"
          >
            <Select
              items={CURRENCIES}
              onValueChange={(value) => set("currency", String(value))}
              value={draft.currency}
            >
              <SelectTrigger
                className="w-full"
                id="general-currency-input"
                size="sm"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(CURRENCIES).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </SettingsRow>
          <SettingsRow
            description="Reports group quarters from this month."
            htmlFor="general-fiscal-year-input"
            id="general-fiscal-year"
            label="Fiscal year starts in"
          >
            <Select
              items={MONTHS}
              onValueChange={(value) => set("fiscalYearStart", String(value))}
              value={draft.fiscalYearStart}
            >
              <SelectTrigger
                className="w-full"
                id="general-fiscal-year-input"
                size="sm"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(MONTHS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </SettingsRow>
        </SettingsSection>
      </form>

      <DangerZone>
        <TransferOwnershipRow
          canTransfer={isOwner}
          currentMemberId={currentMemberId}
          members={members}
          onTransfer={onTransfer}
        />
        <DeleteWorkspaceRow canDelete={isOwner} name={saved.name} />
      </DangerZone>

      <p aria-live="polite" className="sr-only" role="status">
        {announcement}
      </p>

      {dirty ? (
        <UnsavedChangesBar
          form={GENERAL_FORM_ID}
          onDiscard={() => {
            setDraft(saved);
            setSubmitted(false);
          }}
        />
      ) : null}
    </div>
  );
}

function WorkspaceIconPicker({
  icon,
  onChange,
}: {
  icon: string | null;
  onChange: (icon: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger
        render={
          <Button
            aria-label="Change workspace icon"
            className="w-fit gap-2"
            size="sm"
            variant="outline"
          />
        }
      >
        <IconPickerValue fallback="—" value={icon} />
        Change icon
      </PopoverTrigger>
      <PopoverContent align="end" className="w-fit p-0">
        <IconPicker
          onValueChange={(next, reason) => {
            onChange(next);
            // Stay open while a colour or Shuffle changes the icon.
            if (reason !== "color" && reason !== "shuffle") {
              setOpen(false);
            }
          }}
          value={icon}
        />
      </PopoverContent>
    </Popover>
  );
}

function TransferOwnershipRow({
  canTransfer,
  currentMemberId,
  members,
  onTransfer,
}: {
  canTransfer: boolean;
  currentMemberId: string;
  members: readonly Member[];
  onTransfer: (memberId: string) => void;
}) {
  const candidates = members.filter(
    (m) => m.id !== currentMemberId && m.role !== "guest"
  );
  const owner = members.find((m) => m.role === "owner");
  const [target, setTarget] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const items = Object.fromEntries(candidates.map((m) => [m.id, m.name]));
  const chosen = candidates.find((m) => m.id === target);

  return (
    <DangerRow
      description={
        canTransfer
          ? `${owner?.name} is the owner. The new owner can manage billing and delete the workspace; you stay on as an admin.`
          : `${owner?.name ?? "Someone else"} owns this workspace. Only the owner can transfer it.`
      }
      id="general-transfer"
      title="Transfer ownership"
    >
      <Select
        disabled={!canTransfer}
        items={items}
        onValueChange={(value) => setTarget(value ? String(value) : null)}
        value={target}
      >
        <SelectTrigger
          aria-label="New owner"
          className="w-full sm:w-44"
          size="sm"
        >
          <SelectValue placeholder="Choose a member" />
        </SelectTrigger>
        <SelectContent>
          {candidates.map((m) => (
            <SelectItem key={m.id} value={m.id}>
              {m.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <AlertDialog onOpenChange={setOpen} open={open}>
        <AlertDialogTrigger
          disabled={!(canTransfer && chosen)}
          render={<Button size="sm" variant="outline" />}
        >
          Transfer
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Make {chosen?.name} the owner?</AlertDialogTitle>
            <AlertDialogDescription>
              They can delete the workspace and change everyone's role,
              including yours. You become an admin.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (chosen) {
                  onTransfer(chosen.id);
                  setTarget(null);
                }
                setOpen(false);
              }}
            >
              Transfer ownership
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DangerRow>
  );
}

function DeleteWorkspaceRow({
  canDelete,
  name,
}: {
  canDelete: boolean;
  name: string;
}) {
  const [typed, setTyped] = useState("");
  const [deleted, setDeleted] = useState(false);
  const [open, setOpen] = useState(false);

  let summary =
    "Permanently deletes every record, file and message for everyone. This can't be undone.";
  if (deleted) {
    summary =
      "Workspace scheduled for deletion. Everyone loses access in 14 days.";
  } else if (!canDelete) {
    summary = "Only the owner can delete the workspace.";
  }

  return (
    <DangerRow
      description={summary}
      id="general-delete"
      title="Delete workspace"
      wash
    >
      <AlertDialog
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) {
            setTyped("");
          }
        }}
        open={open}
      >
        <AlertDialogTrigger
          disabled={deleted || !canDelete}
          render={
            <Button
              className="text-destructive hover:text-destructive active:text-destructive"
              size="sm"
              variant="outline"
            />
          }
        >
          Delete workspace
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Everyone loses access in 14 days, and then the data is gone. Type{" "}
              <strong>{name}</strong> to confirm.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Input
            aria-label="Type the workspace name to confirm"
            autoComplete="off"
            onChange={(event) => setTyped(event.target.value)}
            value={typed}
          />
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={!confirmationMatches(name, typed)}
              onClick={() => {
                setDeleted(true);
                setOpen(false);
              }}
              variant="destructive"
            >
              Delete workspace
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DangerRow>
  );
}
