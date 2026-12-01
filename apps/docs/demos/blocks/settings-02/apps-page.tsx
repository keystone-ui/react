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
import { Checkbox } from "@keystoneui/react/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@keystoneui/react/dropdown-menu";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@keystoneui/react/empty";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@keystoneui/react/field";
import { FilterChip, FilterChips } from "@keystoneui/react/filter-chips";
import { Input } from "@keystoneui/react/input";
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
import { Reel } from "@keystoneui/react/reel";
import { Switch } from "@keystoneui/react/switch";
import { Tabs, TabsList, TabsTrigger } from "@keystoneui/react/tabs";
import {
  Check as CheckIcon,
  Ellipsis as EllipsisIcon,
  Search as SearchIcon,
} from "lucide-react";
import { useState } from "react";
import { APP_COLOR_LOGOS, APP_LOGOS } from "./app-logos";
import {
  type Agent,
  APP_CATEGORIES,
  type App,
  type AppCategory,
  type AppConnection,
  type AppTab,
  appSections,
  connectStepError,
  countAppsByCategory,
  searchApps,
} from "./integrations-model";
import { settingsHref } from "./settings-index";
import { SettingsPageHeader, settingsRowId } from "./settings-parts";

const ALL_CATEGORIES = "all";

/** Where Manage opens the dialog: a new connection starts at sign-in. */
interface Connecting {
  app: App;
  existing: AppConnection | null;
}

export function AppsPage({
  agents,
  apps,
  connections,
  description,
  onConnectionsChange,
}: {
  agents: readonly Agent[];
  apps: readonly App[];
  connections: readonly AppConnection[];
  description: string;
  onConnectionsChange: (connections: AppConnection[]) => void;
}) {
  const [tab, setTab] = useState<AppTab>("all");
  const [category, setCategory] = useState<string>(ALL_CATEGORIES);
  const [query, setQuery] = useState("");
  const [connecting, setConnecting] = useState<Connecting | null>(null);
  const [disconnecting, setDisconnecting] = useState<App | null>(null);

  const searched = searchApps(apps, connections, { query, tab });
  const counts = countAppsByCategory(searched);
  const sections = appSections(apps, connections, {
    category: category === ALL_CATEGORIES ? null : (category as AppCategory),
    query,
    tab,
  });
  const connectionFor = (app: App) =>
    connections.find((c) => c.appId === app.id) ?? null;

  const clearFilters = () => {
    setQuery("");
    setCategory(ALL_CATEGORIES);
    setTab("all");
  };

  return (
    <div className="@container/apps flex flex-col gap-6">
      <SettingsPageHeader description={description} title="Apps" />

      <section
        aria-label="App library"
        className="flex scroll-mt-6 flex-col gap-4 rounded-sm outline-2 outline-transparent outline-offset-4 transition-[outline-color] duration-(--duration-slow) ease-(--ease-ks-out) data-highlighted:outline-ring/60"
        id={settingsRowId("apps-library")}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Tabs onValueChange={(value) => setTab(value as AppTab)} value={tab}>
            <TabsList>
              <TabsTrigger value="all">All apps</TabsTrigger>
              <TabsTrigger value="connected">
                Connected
                <span className="text-muted-foreground tabular-nums">
                  {connections.length}
                </span>
              </TabsTrigger>
            </TabsList>
          </Tabs>
          {/* Default height: the tabs list beside it is 40px. */}
          <InputGroup className="w-full sm:w-64">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              aria-label="Search apps"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search apps"
              type="search"
              value={query}
            />
          </InputGroup>
        </div>
        <Reel>
          <FilterChips
            aria-label="Category"
            onValueChange={(value) => setCategory(value ?? ALL_CATEGORIES)}
            value={category}
          >
            <FilterChip count={searched.length} value={ALL_CATEGORIES}>
              All
            </FilterChip>
            {APP_CATEGORIES.map((c) => (
              <FilterChip count={counts[c.id]} key={c.id} value={c.id}>
                {c.label}
              </FilterChip>
            ))}
          </FilterChips>
        </Reel>

        {sections.length === 0 ? (
          <Empty className="rounded-xl border border-dashed">
            <EmptyHeader>
              <EmptyTitle>
                {tab === "connected" && !query && category === ALL_CATEGORIES
                  ? "No apps connected yet"
                  : "No apps match"}
              </EmptyTitle>
              <EmptyDescription>
                Connect an app to let agents and automations use it.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button onClick={clearFilters} size="sm" variant="outline">
                Browse all apps
              </Button>
            </EmptyContent>
          </Empty>
        ) : (
          sections.map((section) => (
            <section
              aria-labelledby={`apps-section-${section.id}`}
              className="flex flex-col gap-2"
              key={section.id}
            >
              <h2
                className="font-medium text-muted-foreground text-sm"
                id={`apps-section-${section.id}`}
              >
                {section.label}
              </h2>
              <ul className="grid @4xl/apps:grid-cols-3 @xl/apps:grid-cols-2 gap-3">
                {section.apps.map((app) => (
                  <li key={app.id}>
                    <AppCard
                      app={app}
                      connection={connectionFor(app)}
                      onConnect={() =>
                        setConnecting({ app, existing: connectionFor(app) })
                      }
                      onDisconnect={() => setDisconnecting(app)}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </section>

      <Modal
        onOpenChange={(open) => (open ? null : setConnecting(null))}
        open={connecting !== null}
      >
        <ModalContent>
          {connecting ? (
            // Keyed so each open starts from the app it connects.
            <ConnectAppFlow
              agents={agents.filter((a) => a.enabled)}
              app={connecting.app}
              existing={connecting.existing}
              key={connecting.app.id}
              onDone={(connection) => {
                onConnectionsChange([
                  ...connections.filter((c) => c.appId !== connection.appId),
                  connection,
                ]);
                setConnecting(null);
              }}
            />
          ) : null}
        </ModalContent>
      </Modal>

      <AlertDialog
        onOpenChange={(open) => (open ? null : setDisconnecting(null))}
        open={disconnecting !== null}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Disconnect {disconnecting?.name}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Agents and automations stop using it at once. Records it added
              stay.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                onConnectionsChange(
                  connections.filter((c) => c.appId !== disconnecting?.id)
                );
                setDisconnecting(null);
              }}
              variant="destructive"
            >
              Disconnect
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/**
 * The app's mark: in full color on a white tile when the brand supplies one,
 * else in white on its brand color, else its initial.
 */
function AppTile({ app }: { app: App }) {
  const color = APP_COLOR_LOGOS[app.id];
  const logo = APP_LOGOS[app.id];
  if (color) {
    return (
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)]"
      >
        <svg aria-hidden="true" className="size-5" viewBox={color.viewBox}>
          {color.paths.map((p) => (
            <path d={p.d} fill={p.fill} key={p.d} />
          ))}
        </svg>
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex size-9 shrink-0 items-center justify-center rounded-lg font-semibold text-sm text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12)]"
      style={{ backgroundColor: app.color }}
    >
      {logo ? (
        <svg
          aria-hidden="true"
          className="size-[18px]"
          fill="currentColor"
          viewBox="0 0 24 24"
        >
          <path d={logo} />
        </svg>
      ) : (
        app.name.charAt(0)
      )}
    </span>
  );
}

function AppCard({
  app,
  connection,
  onConnect,
  onDisconnect,
}: {
  app: App;
  connection: AppConnection | null;
  onConnect: () => void;
  onDisconnect: () => void;
}) {
  return (
    <article
      aria-label={app.name}
      className="flex h-full flex-col gap-3 rounded-xl border border-border-muted bg-card p-4"
    >
      <div className="flex items-center gap-3">
        <AppTile app={app} />
        <h3 className="flex min-w-0 items-center gap-2 font-medium text-sm">
          <span className="truncate">{app.name}</span>
          {app.badge ? <Badge variant="outline">{app.badge}</Badge> : null}
        </h3>
        <div className="ms-auto shrink-0">
          {connection ? (
            // Connected reads as a status, not a button; its actions sit
            // behind the ellipsis beside it.
            <div className="flex items-center gap-1">
              <span className="flex items-center gap-1.5 text-muted-foreground text-sm">
                <CheckIcon
                  aria-hidden="true"
                  className="size-4 text-(--success-text,var(--success))"
                />
                Connected
              </span>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      aria-label={`Manage ${app.name}`}
                      size="icon-xs"
                      variant="ghost"
                    />
                  }
                >
                  <EllipsisIcon />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={onConnect}>
                    Manage access
                  </DropdownMenuItem>
                  {app.id === "slack" ? (
                    <DropdownMenuItem
                      render={<a href={settingsHref("notifications-slack")} />}
                    >
                      Notification settings
                    </DropdownMenuItem>
                  ) : null}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={onDisconnect}
                    variant="destructive"
                  >
                    Disconnect
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : (
            <Button
              aria-label={`Connect ${app.name}`}
              onClick={onConnect}
              size="xs"
              variant="outline"
            >
              Connect
            </Button>
          )}
        </div>
      </div>
      <p className="text-muted-foreground text-sm">{app.blurb}</p>
    </article>
  );
}

const STEPS = ["Sign in", "Access", "Agents"] as const;

/**
 * Connecting takes three steps in one dialog: sign in to the app, choose what
 * it may touch, choose which agents may use it. Managing an app you already
 * connected skips the sign-in.
 */
function ConnectAppFlow({
  agents,
  app,
  existing,
  onDone,
}: {
  agents: readonly Agent[];
  app: App;
  existing: AppConnection | null;
  onDone: (connection: AppConnection) => void;
}) {
  const [step, setStep] = useState(existing ? 1 : 0);
  const [account, setAccount] = useState(existing?.account ?? "");
  const [permissions, setPermissions] = useState<string[]>(
    existing?.permissions ?? app.permissions.map((p) => p.id)
  );
  const [chosen, setChosen] = useState<string[]>(
    existing?.agents ?? agents.filter((a) => a.default).map((a) => a.id)
  );
  const [submitted, setSubmitted] = useState(false);
  const stepError = connectStepError(step, account, permissions);
  const shownError = submitted ? stepError : null;
  const last = step === STEPS.length - 1;
  let submitLabel = "Continue";
  if (last) {
    submitLabel = existing ? "Save" : `Connect ${app.name}`;
  }

  const next = () => {
    if (stepError) {
      setSubmitted(true);
      return;
    }
    setSubmitted(false);
    if (last) {
      onDone({
        account: account.trim(),
        agents: chosen,
        appId: app.id,
        permissions,
      });
    } else {
      setStep(step + 1);
    }
  };

  const titles = [
    `Connect ${app.name}`,
    `Choose what ${app.name} can access`,
    `Choose which agents can use ${app.name}`,
  ];
  const descriptions = [
    `Sign in with the ${app.name} account you want to connect. Your password goes to ${app.name}, never to us.`,
    `Signed in as ${account.trim()}. Turn off anything agents shouldn't touch.`,
    "Only agents that are on are listed. You can change this later.",
  ];

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        next();
      }}
    >
      <ModalHeader>
        <div className="flex items-center gap-3">
          <AppTile app={app} />
          <p className="text-muted-foreground text-xs">
            Step {step + 1} of {STEPS.length} · {STEPS[step]}
          </p>
        </div>
        <ModalTitle>{titles[step]}</ModalTitle>
        <ModalDescription>{descriptions[step]}</ModalDescription>
      </ModalHeader>

      {step === 0 ? (
        <Field data-invalid={shownError ? true : undefined}>
          <FieldLabel htmlFor="connect-account">{app.name} account</FieldLabel>
          <Input
            aria-invalid={shownError ? true : undefined}
            autoComplete="email"
            id="connect-account"
            onChange={(event) => setAccount(event.target.value)}
            placeholder="you@company.com"
            type="email"
            value={account}
          />
          {shownError ? <FieldError>{shownError}</FieldError> : null}
        </Field>
      ) : null}

      {step === 1 ? (
        <AccessStep
          app={app}
          error={shownError}
          onChange={setPermissions}
          value={permissions}
        />
      ) : null}

      {step === 2 ? (
        <AgentsStep agents={agents} onChange={setChosen} value={chosen} />
      ) : null}

      <ModalFooter>
        {step > (existing ? 1 : 0) ? (
          <Button
            onClick={() => {
              setSubmitted(false);
              setStep(step - 1);
            }}
            type="button"
            variant="outline"
          >
            Back
          </Button>
        ) : (
          <ModalClose render={<Button variant="outline" />}>Cancel</ModalClose>
        )}
        <Button type="submit">{submitLabel}</Button>
      </ModalFooter>
    </form>
  );
}

function AccessStep({
  app,
  error,
  onChange,
  value,
}: {
  app: App;
  error: string | null;
  onChange: (permissions: string[]) => void;
  value: readonly string[];
}) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="sr-only">Access</legend>
      {app.permissions.map((p) => (
        <Field key={p.id} orientation="horizontal">
          <FieldContent>
            <FieldLabel htmlFor={`connect-${p.id}`}>{p.label}</FieldLabel>
            <FieldDescription>{p.description}</FieldDescription>
          </FieldContent>
          <Switch
            checked={value.includes(p.id)}
            id={`connect-${p.id}`}
            onCheckedChange={(on) =>
              onChange(
                app.permissions
                  .map((x) => x.id)
                  .filter((id) => (id === p.id ? on : value.includes(id)))
              )
            }
          />
        </Field>
      ))}
      {error ? <FieldError>{error}</FieldError> : null}
    </fieldset>
  );
}

function AgentsStep({
  agents,
  onChange,
  value,
}: {
  agents: readonly Agent[];
  onChange: (agents: string[]) => void;
  value: readonly string[];
}) {
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="sr-only">Agents</legend>
      {agents.map((agent) => (
        <Field key={agent.id} orientation="horizontal">
          <Checkbox
            checked={value.includes(agent.id)}
            id={`connect-agent-${agent.id}`}
            onCheckedChange={(checked) =>
              onChange(
                agents
                  .map((a) => a.id)
                  .filter((id) =>
                    id === agent.id ? checked : value.includes(id)
                  )
              )
            }
          />
          <FieldLabel htmlFor={`connect-agent-${agent.id}`}>
            {agent.name}
          </FieldLabel>
        </Field>
      ))}
      {value.length === 0 ? (
        <FieldDescription>
          With none chosen, only automations use it.
        </FieldDescription>
      ) : null}
    </fieldset>
  );
}
