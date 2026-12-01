"use client";

import { Alert, AlertDescription } from "@keystoneui/react/alert";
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
import { Avatar, AvatarFallback } from "@keystoneui/react/avatar";
import { Badge } from "@keystoneui/react/badge";
import { Button } from "@keystoneui/react/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@keystoneui/react/dropdown-menu";
import { Field, FieldDescription, FieldLabel } from "@keystoneui/react/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@keystoneui/react/input-group";
import {
  Modal,
  ModalClose,
  ModalContent,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from "@keystoneui/react/modal";
import { RelativeTime } from "@keystoneui/react/relative-time";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@keystoneui/react/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@keystoneui/react/table";
import { Textarea } from "@keystoneui/react/textarea";
import {
  Ellipsis as EllipsisIcon,
  Search as SearchIcon,
  UserPlus as UserPlusIcon,
} from "lucide-react";
import { useState } from "react";

import { nameInitials } from "./account-model";
import { DEMO_NOW_MS, type Invite } from "./mock-settings";
import { SettingsPageHeader, settingsRowId } from "./settings-parts";
import {
  ASSIGNABLE_ROLES,
  filterMembers,
  type Member,
  parseInvites,
  ROLE_LABELS,
  type Role,
  removalError,
  roleChangeError,
} from "./workspace-model";

const ROLE_ITEMS = Object.fromEntries(
  ASSIGNABLE_ROLES.map((r) => [r, ROLE_LABELS[r]])
);

export function PeoplePage({
  allowedDomains,
  currentMemberId,
  description,
  invites,
  members,
  onInvitesChange,
  onMembersChange,
}: {
  allowedDomains: readonly string[];
  currentMemberId: string;
  description: string;
  invites: readonly Invite[];
  members: readonly Member[];
  onInvitesChange: (invites: Invite[]) => void;
  onMembersChange: (members: Member[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [removing, setRemoving] = useState<Member | null>(null);
  const shown = filterMembers(members, query);

  const changeRole = (member: Member, role: Role) => {
    const error = roleChangeError(members, member.id, role);
    if (error) {
      setNotice(error);
      return;
    }
    setNotice(null);
    onMembersChange(
      members.map((m) => (m.id === member.id ? { ...m, role } : m))
    );
  };

  const askToRemove = (member: Member) => {
    const error = removalError(members, member.id);
    if (error) {
      setNotice(error);
      return;
    }
    setNotice(null);
    setRemoving(member);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <SettingsPageHeader description={description} title="People" />
        <InviteModal
          allowedDomains={allowedDomains}
          existing={[
            ...members.map((m) => m.email),
            ...invites.map((i) => i.email),
          ]}
          onInvite={(emails, role) =>
            onInvitesChange([
              ...emails.map((email, index) => ({
                email,
                id: `invite-${DEMO_NOW_MS}-${invites.length + index}`,
                role,
                sentAt: DEMO_NOW_MS,
              })),
              ...invites,
            ])
          }
        />
      </div>

      <section
        aria-labelledby="people-members-title"
        className="flex scroll-mt-6 flex-col gap-3 rounded-sm outline-2 outline-transparent outline-offset-4 transition-[outline-color] duration-(--duration-slow) ease-(--ease-ks-out) data-highlighted:outline-ring/60"
        id={settingsRowId("people-members")}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-medium" id="people-members-title">
            Members{" "}
            <span className="text-muted-foreground tabular-nums">
              {members.length}
            </span>
          </h2>
          <InputGroup className="w-full sm:w-64" size="sm">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              aria-label="Search members"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name or email"
              type="search"
              value={query}
            />
          </InputGroup>
        </div>

        {notice ? (
          <Alert variant="error">
            <AlertDescription>{notice}</AlertDescription>
          </Alert>
        ) : null}

        <div className="overflow-hidden rounded-xl border">
          <Table size="lg">
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead className="w-36">Role</TableHead>
                <TableHead className="hidden w-32 sm:table-cell">
                  Last active
                </TableHead>
                <TableHead className="w-0">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.length === 0 ? (
                <TableRow>
                  <TableCell
                    className="py-6 text-center text-muted-foreground"
                    colSpan={4}
                  >
                    No one matches “{query.trim()}”.
                  </TableCell>
                </TableRow>
              ) : null}
              {shown.map((member) => (
                <TableRow key={member.id}>
                  <TableCell className="max-w-0">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar className="size-7">
                        <AvatarFallback className="text-xs">
                          {nameInitials(member.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate font-medium">
                          {member.name}
                          {member.id === currentMemberId ? (
                            <span className="font-normal text-muted-foreground">
                              {" "}
                              (you)
                            </span>
                          ) : null}
                        </p>
                        <p className="truncate text-muted-foreground text-xs">
                          {member.email}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {member.role === "owner" ? (
                      <Badge variant="secondary">Owner</Badge>
                    ) : (
                      <Select
                        items={ROLE_ITEMS}
                        onValueChange={(value) =>
                          changeRole(member, value as Role)
                        }
                        value={member.role}
                      >
                        <SelectTrigger
                          aria-label={`Role for ${member.name}`}
                          className="w-full"
                          size="sm"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ASSIGNABLE_ROLES.map((role) => (
                            <SelectItem key={role} value={role}>
                              {ROLE_LABELS[role]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">
                    <RelativeTime
                      date={member.lastActiveAt}
                      live={false}
                      now={DEMO_NOW_MS}
                    />
                  </TableCell>
                  <TableCell className="text-end">
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            aria-label={`More actions for ${member.name}`}
                            size="icon-sm"
                            variant="ghost"
                          />
                        }
                      >
                        <EllipsisIcon />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => askToRemove(member)}
                          variant="destructive"
                        >
                          Remove from workspace
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>

      <InvitesSection invites={invites} onInvitesChange={onInvitesChange} />

      <AlertDialog
        onOpenChange={(open) => (open ? null : setRemoving(null))}
        open={removing !== null}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {removing?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              They lose access right away. What they created stays in the
              workspace.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                onMembersChange(members.filter((m) => m.id !== removing?.id));
                setRemoving(null);
              }}
              variant="destructive"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function InvitesSection({
  invites,
  onInvitesChange,
}: {
  invites: readonly Invite[];
  onInvitesChange: (invites: Invite[]) => void;
}) {
  return (
    <section
      aria-labelledby="people-invites-title"
      className="flex scroll-mt-6 flex-col gap-3 rounded-sm outline-2 outline-transparent outline-offset-4 transition-[outline-color] duration-(--duration-slow) ease-(--ease-ks-out) data-highlighted:outline-ring/60"
      id={settingsRowId("people-invites")}
    >
      <h2 className="font-medium" id="people-invites-title">
        Invitations{" "}
        <span className="text-muted-foreground tabular-nums">
          {invites.length}
        </span>
      </h2>
      {invites.length === 0 ? (
        <p className="rounded-xl border border-dashed px-4 py-6 text-center text-muted-foreground text-sm">
          No invitations waiting. People you invite show here until they join.
        </p>
      ) : (
        <div className="overflow-hidden rounded-xl border">
          <Table size="sm">
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead className="w-24">Role</TableHead>
                <TableHead className="hidden w-32 sm:table-cell">
                  Sent
                </TableHead>
                <TableHead className="w-0">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invites.map((invite) => (
                <TableRow key={invite.id}>
                  <TableCell className="max-w-0 truncate">
                    {invite.email}
                  </TableCell>
                  <TableCell>{ROLE_LABELS[invite.role]}</TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">
                    <RelativeTime
                      date={invite.sentAt}
                      live={false}
                      now={DEMO_NOW_MS}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        aria-label={`Resend invitation to ${invite.email}`}
                        onClick={() =>
                          onInvitesChange(
                            invites.map((i) =>
                              i.id === invite.id
                                ? { ...i, sentAt: DEMO_NOW_MS }
                                : i
                            )
                          )
                        }
                        size="sm"
                        variant="ghost"
                      >
                        Resend
                      </Button>
                      <Button
                        aria-label={`Revoke invitation to ${invite.email}`}
                        onClick={() =>
                          onInvitesChange(
                            invites.filter((i) => i.id !== invite.id)
                          )
                        }
                        size="sm"
                        variant="ghost"
                      >
                        Revoke
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </section>
  );
}

function InviteModal({
  allowedDomains,
  existing,
  onInvite,
}: {
  allowedDomains: readonly string[];
  existing: readonly string[];
  onInvite: (emails: string[], role: Exclude<Role, "owner">) => void;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [role, setRole] = useState<Exclude<Role, "owner">>("member");
  const parsed = parseInvites(text, existing, allowedDomains);
  const problems = [
    parsed.invalid.length > 0
      ? `Not an email address: ${parsed.invalid.join(", ")}.`
      : null,
    parsed.alreadyIn.length > 0
      ? `Already in the workspace or invited: ${parsed.alreadyIn.join(", ")}.`
      : null,
    parsed.blockedDomain.length > 0
      ? `Outside your allowed domains (${allowedDomains.join(", ")}): ${parsed.blockedDomain.join(", ")}.`
      : null,
  ].filter((p): p is string => p !== null);
  const count = parsed.valid.length;

  return (
    <Modal
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setText("");
          setRole("member");
        }
      }}
      open={open}
    >
      <Button onClick={() => setOpen(true)} size="sm">
        <UserPlusIcon />
        Invite people
      </Button>
      <ModalContent>
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (count > 0) {
              onInvite(parsed.valid, role);
              setOpen(false);
              setText("");
            }
          }}
        >
          <ModalHeader>
            <ModalTitle>Invite people</ModalTitle>
            <ModalDescription>
              They get an email with a link to join. Invitations last 7 days.
            </ModalDescription>
          </ModalHeader>
          <Field>
            <FieldLabel htmlFor="people-invite-emails">
              Email addresses
            </FieldLabel>
            <Textarea
              id="people-invite-emails"
              onChange={(event) => setText(event.target.value)}
              placeholder="grace@keystoneui.io, alan@keystoneui.io"
              rows={3}
              value={text}
            />
            <FieldDescription>
              Paste a list: commas, spaces or new lines all work.
            </FieldDescription>
            {problems.map((problem) => (
              <p className="text-destructive text-sm" key={problem}>
                {problem}
              </p>
            ))}
          </Field>
          <Field>
            <FieldLabel htmlFor="people-invite-role">Role</FieldLabel>
            <Select
              items={ROLE_ITEMS}
              onValueChange={(value) =>
                setRole(value as Exclude<Role, "owner">)
              }
              value={role}
            >
              <SelectTrigger className="w-full" id="people-invite-role">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ASSIGNABLE_ROLES.map((r) => (
                  <SelectItem key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <ModalFooter>
            <ModalClose render={<Button variant="outline" />}>
              Cancel
            </ModalClose>
            <Button disabled={count === 0} type="submit">
              {count > 1 ? `Send ${count} invitations` : "Send invitation"}
            </Button>
          </ModalFooter>
        </form>
      </ModalContent>
    </Modal>
  );
}
