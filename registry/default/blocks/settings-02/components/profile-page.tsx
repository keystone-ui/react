"use client";

import { type ChangeEvent, useState } from "react";
import {
  type AccountProfile,
  cleanProfile,
  nameInitials,
  profileChanges,
  profileErrors,
} from "@/components/account-model";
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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirmationMatches } from "@/components/workspace-model";

const PROFILE_FORM_ID = "settings-profile-form";

/**
 * The saved profile comes from the shell, so it survives a trip to another
 * page; the draft is this page's own and is dropped when you leave.
 */
export function ProfilePage({
  description,
  onSave,
  saved,
}: {
  description: string;
  onSave: (profile: AccountProfile) => void;
  saved: AccountProfile;
}) {
  const [draft, setDraft] = useState(saved);
  const [submitted, setSubmitted] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const errors = submitted ? profileErrors(draft) : {};
  const dirty = profileChanges(saved, draft).length > 0;

  const field = (key: keyof AccountProfile) => ({
    "aria-invalid": Boolean(errors[key]) || undefined,
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      const value = event.target.value;
      setAnnouncement("");
      setDraft((prev) => ({ ...prev, [key]: value }));
    },
    size: "sm" as const,
    value: draft[key],
  });

  return (
    <div className="flex flex-col gap-6">
      <SettingsPageHeader description={description} title="Profile" />

      <form
        id={PROFILE_FORM_ID}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (Object.keys(profileErrors(draft)).length > 0) {
            setSubmitted(true);
            return;
          }
          const clean = cleanProfile(draft);
          onSave(clean);
          setDraft(clean);
          setSubmitted(false);
          setAnnouncement("Profile saved.");
        }}
      >
        <SettingsSection
          description="Your teammates see this next to your comments and assignments."
          title="Personal details"
        >
          <div className="flex items-center gap-3 pb-4">
            <Avatar className="size-12">
              <AvatarFallback>{nameInitials(saved.name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 text-sm">
              <p className="truncate font-medium">{saved.name}</p>
              <p className="truncate text-muted-foreground">
                {saved.jobTitle || saved.email}
              </p>
            </div>
          </div>
          <SettingsRow
            error={errors.name}
            htmlFor="profile-name-input"
            id="profile-name"
            label="Full name"
          >
            <Input
              autoComplete="name"
              id="profile-name-input"
              {...field("name")}
            />
          </SettingsRow>
          <SettingsRow
            description="Optional."
            htmlFor="profile-job-title-input"
            id="profile-job-title"
            label="Job title"
          >
            <Input
              autoComplete="organization-title"
              id="profile-job-title-input"
              {...field("jobTitle")}
            />
          </SettingsRow>
          <SettingsRow
            description="Where we send sign-in links and notifications."
            error={errors.email}
            htmlFor="profile-email-input"
            id="profile-email"
            label="Email"
          >
            <Input
              autoComplete="email"
              id="profile-email-input"
              type="email"
              {...field("email")}
            />
          </SettingsRow>
          <SettingsRow
            description="Optional. Used only for sign-in codes."
            error={errors.phone}
            htmlFor="profile-phone-input"
            id="profile-phone"
            label="Phone"
          >
            <Input
              autoComplete="tel"
              id="profile-phone-input"
              inputMode="tel"
              placeholder="+44 20 7946 0958"
              type="tel"
              {...field("phone")}
            />
          </SettingsRow>
        </SettingsSection>
      </form>

      <DeleteAccountSection email={saved.email} />

      <p aria-live="polite" className="sr-only" role="status">
        {announcement}
      </p>

      {dirty ? (
        <UnsavedChangesBar
          form={PROFILE_FORM_ID}
          onDiscard={() => {
            setDraft(saved);
            setSubmitted(false);
          }}
        />
      ) : null}
    </div>
  );
}

function DeleteAccountSection({ email }: { email: string }) {
  const [typed, setTyped] = useState("");
  const [deleted, setDeleted] = useState(false);
  const [open, setOpen] = useState(false);

  return (
    <DangerZone>
      <DangerRow
        description={
          deleted
            ? "Account scheduled for deletion. You have 30 days to change your mind."
            : "Permanently remove your account, your sessions and your personal data."
        }
        id="profile-delete"
        title="Delete account"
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
            disabled={deleted}
            render={
              <Button
                className="text-destructive hover:text-destructive active:text-destructive"
                size="sm"
                variant="outline"
              />
            }
          >
            Delete account
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account?</AlertDialogTitle>
              <AlertDialogDescription>
                We remove your profile and sessions after 30 days. Type{" "}
                <strong>{email}</strong> to confirm.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <Input
              aria-label="Type your email to confirm"
              autoComplete="off"
              onChange={(event) => setTyped(event.target.value)}
              value={typed}
            />
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                disabled={!confirmationMatches(email, typed)}
                onClick={() => {
                  setDeleted(true);
                  setOpen(false);
                }}
                variant="destructive"
              >
                Delete account
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DangerRow>
    </DangerZone>
  );
}
