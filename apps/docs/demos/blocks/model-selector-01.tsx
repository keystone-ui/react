"use client";

// Adapted from shadcn/ui's AI Elements Model Selector (MIT), rebuilt on
// Keystone's PromptInput: two menus in the toolbar, one for the model and
// one for how hard it thinks, sent along with the message. The model names
// are neutral examples; put your own models in `groups`.

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@keystoneui/react/dropdown-menu";
import {
  PromptInput,
  PromptInputAttachButton,
  PromptInputButton,
  type PromptInputMessage,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptInputTools,
} from "@keystoneui/react/prompt-input";
import { Brain, ChevronDown } from "lucide-react";
import { Fragment, useState } from "react";

interface ModelOption {
  /** A few words on when to pick it. */
  description: string;
  id: string;
  name: string;
}

interface ModelGroup {
  label: string;
  models: ModelOption[];
}

type Effort = "low" | "medium" | "high";

const modelGroups: ModelGroup[] = [
  {
    label: "Cloud",
    models: [
      { description: "Most capable", id: "large", name: "Large" },
      { description: "Fast and capable", id: "standard", name: "Standard" },
      { description: "Fastest", id: "small", name: "Small" },
    ],
  },
  {
    label: "On this device",
    models: [{ description: "Private, offline", id: "local", name: "Local" }],
  },
];

const efforts: { description: string; id: Effort; name: string }[] = [
  { description: "Answers right away", id: "low", name: "Low" },
  { description: "Thinks first", id: "medium", name: "Medium" },
  { description: "Thinks longest", id: "high", name: "High" },
];

/**
 * A prompt with two menus in its toolbar: one picks the model the agent
 * runs, the other how hard it thinks before it answers. Both go to
 * `onSubmit` with the message. Picking an item closes its menu.
 */
function ModelSelectorPrompt({
  defaultEffort = "medium",
  defaultModel = "standard",
  groups = modelGroups,
  onSubmit,
}: {
  /** @default "medium" */
  defaultEffort?: Effort;
  /** The id of the model picked at first. @default "standard" */
  defaultModel?: string;
  groups?: ModelGroup[];
  onSubmit?: (
    message: PromptInputMessage & { effort: Effort; model: string }
  ) => void;
}) {
  const [model, setModel] = useState(defaultModel);
  const [effort, setEffort] = useState<Effort>(defaultEffort);
  const models = groups.flatMap((group) => group.models);
  const currentModel = models.find((item) => item.id === model) ?? models[0];
  const currentEffort =
    efforts.find((item) => item.id === effort) ?? efforts[1];

  return (
    <PromptInput
      onSubmit={(message) => onSubmit?.({ ...message, effort, model })}
    >
      <PromptInputTextarea placeholder="Ask the agent to change your code" />
      <PromptInputToolbar>
        <PromptInputTools>
          <PromptInputAttachButton />
          <DropdownMenu>
            <DropdownMenuTrigger render={<PromptInputButton />}>
              <span className="sr-only">Model: </span>
              {currentModel?.name}
              <ChevronDown aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-60">
              <DropdownMenuRadioGroup onValueChange={setModel} value={model}>
                {groups.map((group, index) => (
                  <Fragment key={group.label}>
                    {index > 0 ? <DropdownMenuSeparator /> : null}
                    <DropdownMenuGroup>
                      <DropdownMenuLabel>{group.label}</DropdownMenuLabel>
                      {group.models.map((item) => (
                        <DropdownMenuRadioItem key={item.id} value={item.id}>
                          {item.name}
                          <span className="ms-auto ps-3 text-muted-foreground text-xs">
                            {item.description}
                          </span>
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuGroup>
                  </Fragment>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger render={<PromptInputButton />}>
              <Brain aria-hidden="true" />
              {currentEffort?.name} effort
              <ChevronDown aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56">
              <DropdownMenuGroup>
                <DropdownMenuLabel>How hard it thinks</DropdownMenuLabel>
                <DropdownMenuRadioGroup
                  onValueChange={(value) => setEffort(value as Effort)}
                  value={effort}
                >
                  {efforts.map((item) => (
                    <DropdownMenuRadioItem key={item.id} value={item.id}>
                      {item.name}
                      <span className="ms-auto ps-3 text-muted-foreground text-xs">
                        {item.description}
                      </span>
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </PromptInputTools>
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
  );
}

export default function ModelSelector01({
  defaultModel,
  groups,
}: {
  defaultModel?: string;
  groups?: ModelGroup[];
}) {
  // `groups` and `defaultModel` replace the sample models, for the stories'
  // worst-case tests.
  const [sent, setSent] = useState<string | null>(null);
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-3 p-4">
      <ModelSelectorPrompt
        defaultModel={defaultModel}
        groups={groups}
        onSubmit={({ effort, model, text }) =>
          setSent(`Sent “${text}” to ${model} at ${effort} effort.`)
        }
      />
      <p className="min-h-5 text-muted-foreground text-xs" role="status">
        {sent}
      </p>
    </div>
  );
}
