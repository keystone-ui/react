"use client";

import { PlusIcon } from "lucide-react";
import { useState } from "react";
import {
  apiKeyFromBytes,
  maskSecret,
  webhookUrlError,
} from "@/components/billing-model";
import {
  type ApiKey,
  type ApiScope,
  DEMO_NOW_MS,
  WEBHOOK_EVENTS,
  type Webhook,
} from "@/components/mock-settings";
import { SecretField } from "@/components/secret-field";
import {
  SettingsPageHeader,
  SettingsSection,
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
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Modal,
  ModalClose,
  ModalContent,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from "@/components/ui/modal";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { RelativeTime } from "@/components/ui/relative-time";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const SCOPES: Record<ApiScope, { description: string; label: string }> = {
  read: {
    description: "Can read records, never change them.",
    label: "Read only",
  },
  write: {
    description: "Can read, create, change and delete records.",
    label: "Read and write",
  },
};

/** Random bytes from the browser. In an app, the server makes the secret. */
function randomBytes(): Uint8Array {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return bytes;
}

export function ApiKeysPage({
  description,
  keys,
  onKeysChange,
  onWebhooksChange,
  webhooks,
}: {
  description: string;
  keys: readonly ApiKey[];
  onKeysChange: (keys: ApiKey[]) => void;
  onWebhooksChange: (webhooks: Webhook[]) => void;
  webhooks: readonly Webhook[];
}) {
  const [revoking, setRevoking] = useState<ApiKey | null>(null);

  return (
    <div className="flex flex-col gap-6">
      <SettingsPageHeader description={description} title="API keys" />

      <SettingsSection
        description="Anyone with a key can use the API as this workspace. Keep keys out of code you share."
        footer={
          <CreateKeyModal onCreate={(key) => onKeysChange([key, ...keys])} />
        }
        settingId="api-keys-list"
        title="Keys"
      >
        {keys.length === 0 ? (
          <p className="py-2 text-muted-foreground text-sm">
            No keys yet. Create one to start using the API.
          </p>
        ) : (
          <Table size="lg">
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead className="hidden w-36 sm:table-cell">Key</TableHead>
                <TableHead className="hidden w-28 md:table-cell">
                  Created
                </TableHead>
                <TableHead className="hidden w-28 sm:table-cell">
                  Last used
                </TableHead>
                <TableHead className="w-0">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {keys.map((key) => (
                <TableRow key={key.id}>
                  <TableCell className="max-w-0">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="truncate font-medium" title={key.name}>
                        {key.name}
                      </span>
                      <Badge className="shrink-0" variant="secondary">
                        {key.scope === "write" ? "Write" : "Read"}
                      </Badge>
                    </span>
                    {/* On a phone the Last used column goes and its value
                        sits under the name, as a member's email does: with
                        it, the name had 38px and showed only an ellipsis. */}
                    <span className="block truncate text-muted-foreground text-xs sm:hidden">
                      {key.lastUsedAt === null ? (
                        "Never used"
                      ) : (
                        <>
                          Last used{" "}
                          <RelativeTime
                            date={key.lastUsedAt}
                            live={false}
                            now={DEMO_NOW_MS}
                          />
                        </>
                      )}
                    </span>
                  </TableCell>
                  <TableCell className="hidden font-mono text-muted-foreground text-xs sm:table-cell">
                    {maskSecret(key.secret)}
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">
                    <RelativeTime
                      date={key.createdAt}
                      live={false}
                      now={DEMO_NOW_MS}
                    />
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">
                    {key.lastUsedAt === null ? (
                      "Never"
                    ) : (
                      <RelativeTime
                        date={key.lastUsedAt}
                        live={false}
                        now={DEMO_NOW_MS}
                      />
                    )}
                  </TableCell>
                  <TableCell className="text-end">
                    <Button
                      aria-label={`Revoke ${key.name}`}
                      onClick={() => setRevoking(key)}
                      size="sm"
                      variant="ghost"
                    >
                      Revoke
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </SettingsSection>

      <SettingsSection
        description="We send a signed POST request to each address when the events you pick happen."
        footer={
          <AddWebhookModal
            onAdd={(hook) => onWebhooksChange([...webhooks, hook])}
          />
        }
        settingId="api-keys-webhooks"
        title="Webhooks"
      >
        {webhooks.length === 0 ? (
          <p className="py-2 text-muted-foreground text-sm">
            No endpoints yet.
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-border-muted">
            {webhooks.map((hook) => (
              <li
                className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0"
                key={hook.id}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-col gap-1.5">
                    {/* URLs on one host differ at the end, which the
                        ellipsis hides; the title has the whole address. */}
                    <p
                      className="truncate font-medium font-mono text-sm"
                      title={hook.url}
                    >
                      {hook.url}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {hook.events.map((event) => (
                        <Badge key={event} variant="secondary">
                          {WEBHOOK_EVENTS[event] ?? event}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <Button
                    aria-label={`Delete endpoint ${hook.url}`}
                    onClick={() =>
                      onWebhooksChange(webhooks.filter((w) => w.id !== hook.id))
                    }
                    size="sm"
                    variant="ghost"
                  >
                    Delete
                  </Button>
                </div>
                <div className="flex flex-col gap-1.5 sm:max-w-sm">
                  <span className="text-muted-foreground text-xs">
                    Signing secret
                  </span>
                  <SecretField
                    label={`signing secret for ${hook.url}`}
                    value={hook.signingSecret}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </SettingsSection>

      <AlertDialog
        onOpenChange={(open) => (open ? null : setRevoking(null))}
        open={revoking !== null}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke {revoking?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Requests with this key fail from now on. Anything still using it
              stops working until it gets a new key.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                onKeysChange(keys.filter((k) => k.id !== revoking?.id));
                setRevoking(null);
              }}
              variant="destructive"
            >
              Revoke key
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/**
 * Two steps in one dialog: name the key and pick what it can do, then see
 * the key once, in full, with Copy. Closing the second step is the only way
 * out, so nobody loses a key by clicking past it.
 */
function CreateKeyModal({ onCreate }: { onCreate: (key: ApiKey) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [scope, setScope] = useState<ApiScope>("read");
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<ApiKey | null>(null);

  const reset = () => {
    setName("");
    setScope("read");
    setError(null);
    setCreated(null);
  };

  return (
    <Modal
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          reset();
        }
      }}
      open={open}
    >
      <Button onClick={() => setOpen(true)} size="sm">
        <PlusIcon />
        Create key
      </Button>
      <ModalContent>
        {created ? (
          <div className="flex flex-col gap-4">
            <ModalHeader>
              <ModalTitle>Copy your new key</ModalTitle>
              <ModalDescription>
                This is the only time you see all of it. Store it somewhere
                safe, such as your secrets manager.
              </ModalDescription>
            </ModalHeader>
            <SecretField label="API key" revealed value={created.secret} />
            <ModalFooter>
              <ModalClose render={<Button />}>I've saved it</ModalClose>
            </ModalFooter>
          </div>
        ) : (
          <form
            className="flex flex-col gap-4"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              if (!name.trim()) {
                setError("Name the key after what uses it.");
                return;
              }
              const key: ApiKey = {
                createdAt: DEMO_NOW_MS,
                id: `key-${Date.now()}`,
                lastUsedAt: null,
                name: name.trim(),
                scope,
                secret: apiKeyFromBytes(randomBytes()),
              };
              onCreate(key);
              setCreated(key);
            }}
          >
            <ModalHeader>
              <ModalTitle>Create an API key</ModalTitle>
              <ModalDescription>
                Give each integration its own key, so you can revoke one without
                breaking the rest.
              </ModalDescription>
            </ModalHeader>
            <Field data-invalid={error ? true : undefined}>
              <FieldLabel htmlFor="api-key-name">Name</FieldLabel>
              <Input
                aria-invalid={error ? true : undefined}
                id="api-key-name"
                onChange={(event) => {
                  setName(event.target.value);
                  setError(null);
                }}
                placeholder="Nightly export"
                value={name}
              />
              {error ? <FieldError>{error}</FieldError> : null}
            </Field>
            <FieldSet>
              <FieldLegend variant="label">Access</FieldLegend>
              <RadioGroup
                onValueChange={(value) => setScope(value as ApiScope)}
                value={scope}
              >
                {(Object.keys(SCOPES) as ApiScope[]).map((s) => (
                  <Field key={s} orientation="horizontal">
                    <RadioGroupItem id={`api-key-scope-${s}`} value={s} />
                    <FieldContent>
                      <FieldLabel htmlFor={`api-key-scope-${s}`}>
                        {SCOPES[s].label}
                      </FieldLabel>
                      <FieldDescription>
                        {SCOPES[s].description}
                      </FieldDescription>
                    </FieldContent>
                  </Field>
                ))}
              </RadioGroup>
            </FieldSet>
            <ModalFooter>
              <ModalClose render={<Button variant="outline" />}>
                Cancel
              </ModalClose>
              <Button type="submit">Create key</Button>
            </ModalFooter>
          </form>
        )}
      </ModalContent>
    </Modal>
  );
}

function AddWebhookModal({ onAdd }: { onAdd: (hook: Webhook) => void }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [events, setEvents] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);

  const urlError = submitted ? webhookUrlError(url) : null;
  const eventsError =
    submitted && events.length === 0 ? "Pick at least one event." : null;

  return (
    <Modal
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setUrl("");
          setEvents([]);
          setSubmitted(false);
        }
      }}
      open={open}
    >
      <Button onClick={() => setOpen(true)} size="sm" variant="outline">
        <PlusIcon />
        Add endpoint
      </Button>
      <ModalContent>
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitted(true);
            if (webhookUrlError(url) || events.length === 0) {
              return;
            }
            const secret = apiKeyFromBytes(randomBytes(), "whsec_").slice(
              0,
              30
            );
            onAdd({
              events,
              id: `hook-${Date.now()}`,
              signingSecret: secret,
              url: url.trim(),
            });
            setOpen(false);
            setUrl("");
            setEvents([]);
            setSubmitted(false);
          }}
        >
          <ModalHeader>
            <ModalTitle>Add an endpoint</ModalTitle>
            <ModalDescription>
              We sign every request, so your endpoint can check it came from us.
            </ModalDescription>
          </ModalHeader>
          <Field data-invalid={urlError ? true : undefined}>
            <FieldLabel htmlFor="webhook-url">Endpoint URL</FieldLabel>
            <Input
              aria-invalid={urlError ? true : undefined}
              autoCapitalize="off"
              id="webhook-url"
              inputMode="url"
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://example.com/webhooks"
              spellCheck={false}
              type="url"
              value={url}
            />
            {urlError ? <FieldError>{urlError}</FieldError> : null}
          </Field>
          <FieldSet data-invalid={eventsError ? true : undefined}>
            <FieldLegend variant="label">Events</FieldLegend>
            <div className="grid gap-2 sm:grid-cols-2">
              {Object.entries(WEBHOOK_EVENTS).map(([value, label]) => (
                <Field key={value} orientation="horizontal">
                  <Checkbox
                    checked={events.includes(value)}
                    id={`webhook-event-${value}`}
                    onCheckedChange={(checked) =>
                      setEvents((prev) =>
                        checked
                          ? [...prev, value]
                          : prev.filter((e) => e !== value)
                      )
                    }
                  />
                  <FieldLabel htmlFor={`webhook-event-${value}`}>
                    {label}
                  </FieldLabel>
                </Field>
              ))}
            </div>
            {eventsError ? <FieldError>{eventsError}</FieldError> : null}
          </FieldSet>
          <ModalFooter>
            <ModalClose render={<Button variant="outline" />}>
              Cancel
            </ModalClose>
            <Button type="submit">Add endpoint</Button>
          </ModalFooter>
        </form>
      </ModalContent>
    </Modal>
  );
}
