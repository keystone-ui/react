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
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@keystoneui/react/collapsible";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@keystoneui/react/field";
import { Input } from "@keystoneui/react/input";
import {
  Modal,
  ModalClose,
  ModalContent,
  ModalDescription,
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
import { Switch } from "@keystoneui/react/switch";
import { Textarea } from "@keystoneui/react/textarea";
import { Toggle } from "@keystoneui/react/toggle";
import { ToggleGroup, ToggleGroupItem } from "@keystoneui/react/toggle-group";
import { cn } from "@keystoneui/react/utils";
import {
  Bot as BotIcon,
  ChevronDown as ChevronDownIcon,
  type LucideIcon,
  PenLine as PenLineIcon,
  Plus as PlusIcon,
  Search as SearchIcon,
  Sparkles as SparklesIcon,
} from "lucide-react";
import { useState } from "react";

import {
  AGENT_MODELS,
  AGENT_TONES,
  type Agent,
  type AgentIcon,
  type AgentMemory,
  type AgentModel,
  type AgentTone,
  agentNameError,
  agentSummary,
  DATA_SOURCES,
  toggleDataSource,
} from "./integrations-model";
import {
  formatCount,
  SettingsPageHeader,
  SettingsRow,
  SettingsSection,
  settingsLabelId,
  settingsRowId,
} from "./settings-parts";

/** "1 saved conversation", "12,840 saved conversations". */
const savedConversations = (n: number) =>
  `${formatCount(n)} saved ${n === 1 ? "conversation" : "conversations"}`;

/** Each kind of agent gets its own hue: the icon in it, on a wash of it. */
const ICONS: Record<AgentIcon, { color: string; icon: LucideIcon }> = {
  assistant: { color: "#8b5cf6", icon: SparklesIcon },
  custom: { color: "#10b981", icon: BotIcon },
  research: { color: "#0ea5e9", icon: SearchIcon },
  writer: { color: "#f59e0b", icon: PenLineIcon },
};

const MODEL_ITEMS = AGENT_MODELS.map((m) => ({ label: m.label, value: m.id }));

const RETENTION_ITEMS = [
  { label: "30 days", value: "30" },
  { label: "90 days", value: "90" },
  { label: "1 year", value: "365" },
];

export function AiAgentsPage({
  agents,
  description,
  memory,
  onAgentsChange,
  onMemoryChange,
}: {
  agents: readonly Agent[];
  description: string;
  memory: AgentMemory;
  onAgentsChange: (agents: Agent[]) => void;
  onMemoryChange: (memory: AgentMemory) => void;
}) {
  // One agent open at a time keeps the list scannable; the default starts open.
  const [open, setOpen] = useState<string | null>(
    agents.find((a) => a.default)?.id ?? null
  );
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Agent | null>(null);
  const [clearing, setClearing] = useState(false);

  const update = (id: string, patch: Partial<Agent>) =>
    onAgentsChange(agents.map((a) => (a.id === id ? { ...a, ...patch } : a)));

  return (
    <div className="flex flex-col gap-6">
      <SettingsPageHeader description={description} title="AI agents" />

      <section
        aria-labelledby="ai-agents-title"
        className="flex scroll-mt-6 flex-col gap-3 rounded-sm outline-2 outline-transparent outline-offset-4 transition-[outline-color] duration-(--duration-slow) ease-(--ease-ks-out) data-highlighted:outline-ring/60"
        id={settingsRowId("ai-agents-list")}
      >
        <div className="flex min-h-8 items-center justify-between gap-3">
          <h2 className="font-medium" id="ai-agents-title">
            Agents{" "}
            <span className="text-muted-foreground tabular-nums">
              {agents.length}
            </span>
          </h2>
          <Button onClick={() => setCreating(true)} size="sm" variant="outline">
            <PlusIcon />
            New agent
          </Button>
        </div>
        <ul className="flex flex-col gap-3">
          {agents.map((agent) => (
            <li key={agent.id}>
              <AgentCard
                agent={agent}
                onChange={(patch) => update(agent.id, patch)}
                onDelete={() => setDeleting(agent)}
                onOpenChange={(next) => setOpen(next ? agent.id : null)}
                open={open === agent.id}
              />
            </li>
          ))}
        </ul>
      </section>

      <SettingsSection
        description="Conversations people have with agents, kept so they can pick one up again."
        settingId="ai-agents-memory"
        title="Memory"
      >
        <SettingsRow id="ai-agents-retention" label="Keep conversations for">
          <Select
            items={RETENTION_ITEMS}
            onValueChange={(value) =>
              onMemoryChange({
                ...memory,
                retentionDays: Number(value) as AgentMemory["retentionDays"],
              })
            }
            value={String(memory.retentionDays)}
          >
            <SelectTrigger
              aria-labelledby={settingsLabelId("ai-agents-retention")}
              className="w-full"
              size="sm"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {RETENTION_ITEMS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingsRow>
        <SettingsRow
          description={
            memory.conversations > 0
              ? `${savedConversations(memory.conversations)}, for everyone in the workspace.`
              : "No saved conversations."
          }
          id="ai-agents-clear-history"
          label="Clear conversation history"
        >
          <Button
            className="self-start @md/field-group:self-end text-destructive"
            disabled={memory.conversations === 0}
            onClick={() => setClearing(true)}
            size="sm"
            variant="outline"
          >
            Clear history
          </Button>
        </SettingsRow>
      </SettingsSection>

      <NewAgentModal
        agents={agents}
        onClose={() => setCreating(false)}
        onCreate={(agent) => {
          onAgentsChange([...agents, agent]);
          setOpen(agent.id);
          setCreating(false);
        }}
        open={creating}
      />

      <AlertDialog
        onOpenChange={(next) => (next ? null : setDeleting(null))}
        open={deleting !== null}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              It leaves the agent picker for everyone. Conversations with it
              stay in history until they expire.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                onAgentsChange(agents.filter((a) => a.id !== deleting?.id));
                setDeleting(null);
              }}
              variant="destructive"
            >
              Delete agent
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog onOpenChange={setClearing} open={clearing}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Clear conversation history?</AlertDialogTitle>
            <AlertDialogDescription>
              This deletes {savedConversations(memory.conversations)} for
              everyone in the workspace. You can't undo it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                onMemoryChange({ ...memory, conversations: 0 });
                setClearing(false);
              }}
              variant="destructive"
            >
              Clear history
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/**
 * An agent as a card: name, model and sources on the header, with its switch;
 * open it to change how it works. A change applies at once, except the
 * instructions, which wait for Save so a half-written prompt never runs.
 */
function AgentCard({
  agent,
  onChange,
  onDelete,
  onOpenChange,
  open,
}: {
  agent: Agent;
  onChange: (patch: Partial<Agent>) => void;
  onDelete: () => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
}) {
  const { color, icon: Icon } = ICONS[agent.icon];
  const rowId = (part: string) => `ai-agent-${agent.id}-${part}`;
  const switchId = `${rowId("enabled")}-input`;

  return (
    <Collapsible
      className="rounded-xl border border-border-muted bg-card"
      onOpenChange={onOpenChange}
      open={open}
    >
      <div className="flex items-center gap-3 p-2 ps-3">
        <CollapsibleTrigger
          className={cn(
            "group/agent flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg p-1 text-start outline-hidden",
            "focus-visible:outline-2 focus-visible:outline-ring/50"
          )}
        >
          <span
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_oklab,var(--agent)_16%,transparent)] text-(--agent)",
              // An agent that is off loses its color.
              !agent.enabled && "bg-muted text-muted-foreground"
            )}
            style={{ "--agent": color } as React.CSSProperties}
          >
            <Icon aria-hidden="true" className="size-4" />
          </span>
          <span className="flex min-w-0 flex-col gap-0.5">
            <span
              className={cn(
                "flex items-center gap-2 font-medium text-sm",
                !agent.enabled && "text-muted-foreground"
              )}
            >
              {agent.name}
              {agent.default ? (
                <Badge variant="secondary">Default</Badge>
              ) : null}
              {agent.custom ? <Badge variant="outline">Custom</Badge> : null}
            </span>
            <span className="truncate text-muted-foreground text-sm">
              {agent.enabled ? agentSummary(agent) : "Off"}
            </span>
          </span>
          <ChevronDownIcon
            aria-hidden="true"
            className="ms-auto size-4 shrink-0 text-muted-foreground transition-[rotate] duration-(--duration-base) ease-(--ease-ks-out) group-data-panel-open/agent:rotate-180"
          />
        </CollapsibleTrigger>
        <Switch
          aria-label={
            agent.default
              ? `${agent.name} is the default agent and stays on`
              : `${agent.name} on`
          }
          checked={agent.enabled}
          disabled={agent.default}
          id={switchId}
          onCheckedChange={(enabled) => onChange({ enabled })}
        />
      </div>
      <CollapsibleContent>
        <div className="border-border-muted border-t p-4">
          <FieldGroup className="gap-0 divide-y divide-border-muted">
            <SettingsRow id={rowId("model")} label="Model">
              <Select
                items={MODEL_ITEMS}
                onValueChange={(model) =>
                  onChange({ model: model as AgentModel })
                }
                value={agent.model}
              >
                <SelectTrigger
                  aria-label={`${agent.name} model`}
                  className="w-full"
                  size="sm"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {AGENT_MODELS.map((m) => (
                    <SelectItem
                      className="h-auto py-1.5"
                      key={m.id}
                      value={m.id}
                    >
                      <span className="flex flex-col">
                        <span>{m.label}</span>
                        <span className="text-muted-foreground text-xs">
                          {m.description}
                        </span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </SettingsRow>
            <SettingsRow id={rowId("tone")} label="Tone">
              <ToggleGroup
                aria-label={`${agent.name} tone`}
                className="w-full"
                onValueChange={(value) =>
                  value[0] ? onChange({ tone: value[0] as AgentTone }) : null
                }
                size="sm"
                value={[agent.tone]}
                variant="outline"
              >
                {AGENT_TONES.map((t) => (
                  <ToggleGroupItem className="flex-1" key={t.id} value={t.id}>
                    {t.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </SettingsRow>
            <InstructionsRow
              agent={agent}
              id={rowId("instructions")}
              onSave={(instructions) => onChange({ instructions })}
            />
            <SettingsRow
              description={
                agent.access.length === 0
                  ? "With none, it answers only from the conversation."
                  : "What it can use in its answers."
              }
              id={rowId("access")}
              label="Can read"
              stacked
            >
              <fieldset
                aria-labelledby={settingsLabelId(rowId("access"))}
                className="flex flex-wrap gap-2"
              >
                {DATA_SOURCES.map((source) => (
                  <Toggle
                    key={source.id}
                    onPressedChange={() =>
                      onChange({
                        access: toggleDataSource(agent.access, source.id),
                      })
                    }
                    indicator="check"
                    pressed={agent.access.includes(source.id)}
                    size="sm"
                    variant="outline"
                  >
                    {source.label}
                  </Toggle>
                ))}
              </fieldset>
            </SettingsRow>
            {agent.custom ? (
              <SettingsRow
                description="It leaves the agent picker for everyone."
                id={rowId("delete")}
                label="Delete agent"
              >
                <Button
                  className="self-start @md/field-group:self-end text-destructive"
                  onClick={onDelete}
                  size="sm"
                  variant="outline"
                >
                  Delete
                </Button>
              </SettingsRow>
            ) : null}
          </FieldGroup>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

function InstructionsRow({
  agent,
  id,
  onSave,
}: {
  agent: Agent;
  id: string;
  onSave: (instructions: string) => void;
}) {
  const [draft, setDraft] = useState(agent.instructions);
  const changed = draft !== agent.instructions;
  const inputId = `${id}-input`;
  return (
    <SettingsRow
      description="How it writes, and what it should always or never do."
      htmlFor={inputId}
      id={id}
      label="Instructions"
      stacked
    >
      <Textarea
        id={inputId}
        onChange={(event) => setDraft(event.target.value)}
        rows={3}
        value={draft}
      />
      {changed ? (
        <div className="flex justify-end gap-2">
          <Button
            onClick={() => setDraft(agent.instructions)}
            size="sm"
            variant="ghost"
          >
            Discard
          </Button>
          <Button onClick={() => onSave(draft.trim())} size="sm">
            Save instructions
          </Button>
        </div>
      ) : null}
    </SettingsRow>
  );
}

function NewAgentModal({
  agents,
  onClose,
  onCreate,
  open,
}: {
  agents: readonly Agent[];
  onClose: () => void;
  onCreate: (agent: Agent) => void;
  open: boolean;
}) {
  return (
    <Modal onOpenChange={(next) => (next ? null : onClose())} open={open}>
      <ModalContent>
        {open ? <NewAgentForm agents={agents} onCreate={onCreate} /> : null}
      </ModalContent>
    </Modal>
  );
}

function NewAgentForm({
  agents,
  onCreate,
}: {
  agents: readonly Agent[];
  onCreate: (agent: Agent) => void;
}) {
  const [name, setName] = useState("");
  const [purpose, setPurpose] = useState("");
  const [model, setModel] = useState<AgentModel>("balanced");
  const [submitted, setSubmitted] = useState(false);
  const error = submitted ? agentNameError(name, agents) : null;

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (agentNameError(name, agents)) {
          setSubmitted(true);
          return;
        }
        const slug = name.trim().toLowerCase().replaceAll(/\s+/g, "-");
        onCreate({
          access: ["records"],
          custom: true,
          default: false,
          description: purpose.trim() || "A custom agent.",
          enabled: true,
          icon: "custom",
          id: `agent-${slug}`,
          instructions: purpose.trim(),
          model,
          name: name.trim(),
          tone: "friendly",
        });
      }}
    >
      <ModalHeader>
        <ModalTitle>New agent</ModalTitle>
        <ModalDescription>
          It starts with your records only. Open it after to give it more.
        </ModalDescription>
      </ModalHeader>
      <Field data-invalid={error ? true : undefined}>
        <FieldLabel htmlFor="new-agent-name">Name</FieldLabel>
        <Input
          aria-invalid={error ? true : undefined}
          id="new-agent-name"
          onChange={(event) => setName(event.target.value)}
          placeholder="Support triage"
          value={name}
        />
        {error ? <FieldError>{error}</FieldError> : null}
      </Field>
      <Field>
        <FieldLabel htmlFor="new-agent-purpose">What it's for</FieldLabel>
        <Textarea
          id="new-agent-purpose"
          onChange={(event) => setPurpose(event.target.value)}
          placeholder="Sort new requests by urgency and suggest who should take them."
          rows={3}
          value={purpose}
        />
        <FieldDescription>Becomes its first instructions.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel id="new-agent-model-label">Model</FieldLabel>
        <Select
          items={MODEL_ITEMS}
          onValueChange={(value) => setModel(value as AgentModel)}
          value={model}
        >
          <SelectTrigger aria-labelledby="new-agent-model-label">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {AGENT_MODELS.map((m) => (
              <SelectItem key={m.id} value={m.id}>
                {m.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <ModalFooter>
        <ModalClose render={<Button variant="outline" />}>Cancel</ModalClose>
        <Button type="submit">Create agent</Button>
      </ModalFooter>
    </form>
  );
}
