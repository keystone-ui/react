import { Button } from "@keystoneui/react/button";
import { Checkbox } from "@keystoneui/react/checkbox";
import { Input } from "@keystoneui/react/input";
import { Label } from "@keystoneui/react/label";
import {
  Stepper,
  StepperContent,
  StepperStep,
  useStepper,
} from "@keystoneui/react/stepper";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";

/** The x component of an inline `transform`, e.g. `translateX(-110%)`. */
const TRANSLATE_X = /translateX\((-?[\d.]+)/;

/**
 * Records the inline `style` an entering step is mounted with.
 *
 * Motion resolves the slide-in side once, from `direction` at mount, renders
 * it as the initial inline transform, then drives the animation itself and
 * rewrites that style -- so the value cannot be read back reliably after the
 * click resolves. A MutationObserver sees the insertion and, through
 * `attributeOldValue`, every value the attribute has held since; the first
 * one carrying a `translateX` is the side the step entered from.
 */
/** The step wrapper a childList record inserted, if any. */
function insertedStepWrapper(record: MutationRecord): HTMLElement | null {
  for (const node of record.addedNodes) {
    if (
      node instanceof HTMLElement &&
      node.querySelector('[data-slot="stepper-step"]')
    ) {
      return node;
    }
  }
  return null;
}

function observeMountTransform(root: Element) {
  let entering: HTMLElement | null = null;
  const styles: string[] = [];
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === "childList") {
        entering = insertedStepWrapper(record) ?? entering;
      } else if (record.target === entering) {
        styles.push(record.oldValue ?? "");
      }
    }
    if (entering) {
      styles.push(entering.getAttribute("style") ?? "");
    }
  });
  observer.observe(root, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeOldValue: true,
    attributeFilter: ["style"],
  });
  return () => {
    observer.disconnect();
    return styles.find((style) => TRANSLATE_X.test(style)) ?? null;
  };
}

const meta = {
  title: "Components/Stepper",
  component: Stepper,
  parameters: {
    docs: {
      description: {
        component: `
# Stepper

An animated multi-step content switcher. Steps transition with direction-aware slide and fade animations, and the container height animates smoothly as content changes.

\`\`\`tsx
import {
  Stepper,
  StepperContent,
  StepperStep,
  useStepper,
} from "@keystoneui/react/stepper";

function MyWizard() {
  const [step, setStep] = useState(0);
  return (
    <Stepper value={step} onValueChange={setStep}>
      <StepperContent>
        <StepperStep>Step 1 content</StepperStep>
        <StepperStep>Step 2 content</StepperStep>
        <StepperStep>Step 3 content</StepperStep>
      </StepperContent>
      <StepperNav />
    </Stepper>
  );
}

function StepperNav() {
  const { goNext, goPrevious, isFirst, isLast } = useStepper();
  return (
    <div className="flex justify-between">
      <Button variant="outline" onClick={goPrevious} disabled={isFirst}>Back</Button>
      <Button onClick={goNext} disabled={isLast}>Continue</Button>
    </div>
  );
}
\`\`\`

## Features

- Direction-aware slide and fade transitions
- Animated height between steps; inside a step the height follows the content at once
- Respects \`prefers-reduced-motion\` via \`useReducedMotion()\`
- Composable: works standalone, inside a Modal, Drawer, or any container
- \`useStepper()\` hook for full navigation control

## API

### Stepper

| Prop | Type | Description |
|------|------|-------------|
| \`value\` | \`number\` | Current step index (0-based) |
| \`onValueChange\` | \`(value: number) => void\` | Callback when step changes |
| \`children\` | \`ReactNode\` | Must contain \`StepperContent\` with \`StepperStep\` children |

### useStepper()

Returns: \`{ value, totalSteps, direction, goTo, goNext, goPrevious, isFirst, isLast }\`
`,
      },
    },
  },
  subcomponents: { StepperStep, StepperContent },
} satisfies Meta<typeof Stepper>;

export default meta;
type Story = StoryObj<typeof Stepper>;

// =============================================================================
// Skeleton placeholder (used across stories)
// =============================================================================
function Skeleton({ width }: { width?: number }) {
  return (
    <div
      className="h-4 animate-pulse rounded-md bg-muted"
      style={{ width: width ?? "100%" }}
    />
  );
}

// =============================================================================
// Shared navigation footer
// =============================================================================
function StepperNav() {
  const { goNext, goPrevious, isFirst, isLast } = useStepper();
  return (
    <div className="mt-6 flex justify-between">
      <Button
        className="rounded-full px-5"
        disabled={isFirst}
        onClick={goPrevious}
        size="sm"
        variant="outline"
      >
        Back
      </Button>
      <Button
        className="rounded-full px-5"
        disabled={isLast}
        onClick={goNext}
        size="sm"
      >
        Continue
      </Button>
    </div>
  );
}

// =============================================================================
// Default
// =============================================================================
function DefaultDemo() {
  const [step, setStep] = useState(0);
  return (
    <div className="mx-auto w-full max-w-[550px] rounded-xl border p-6 shadow-sm">
      <Stepper onValueChange={setStep} value={step}>
        <StepperContent>
          <StepperStep>
            <h2 className="mb-2 font-semibold text-base">This is step one</h2>
            <p className="text-muted-foreground text-sm">
              Usually in this step we would explain why this thing exists and
              what it does. Also, we would show a button to go to the next step.
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <Skeleton width={256} />
              <Skeleton width={192} />
              <Skeleton />
              <Skeleton width={384} />
            </div>
          </StepperStep>
          <StepperStep>
            <h2 className="mb-2 font-semibold text-base">This is step two</h2>
            <p className="text-muted-foreground text-sm">
              Usually in this step we would explain why this thing exists and
              what it does. Also, we would show a button to go to the next step.
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <Skeleton width={256} />
              <Skeleton width={192} />
              <Skeleton width={384} />
            </div>
          </StepperStep>
          <StepperStep>
            <h2 className="mb-2 font-semibold text-base">This is step three</h2>
            <p className="text-muted-foreground text-sm">
              Usually in this step we would explain why this thing exists and
              what it does. Also, we would show a button to go to the next step.
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <Skeleton width={256} />
              <Skeleton width={192} />
              <Skeleton width={128} />
              <Skeleton width={224} />
              <Skeleton width={384} />
            </div>
          </StepperStep>
        </StepperContent>
        <StepperNav />
      </Stepper>
    </div>
  );
}

export const Default: Story = {
  render: () => <DefaultDemo />,
  parameters: {
    docs: {
      description: {
        story:
          "A 3-step walkthrough with skeleton placeholders. Each step has different content height to demonstrate the smooth height animation. Navigate with Back/Continue buttons.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("This is step one")).toBeInTheDocument();

    const content = canvasElement.querySelector(
      '[data-slot="stepper-content"]'
    );
    await expect(content).toHaveAttribute("data-direction", "1");

    await userEvent.click(canvas.getByRole("button", { name: /^continue$/i }));
    await expect(canvas.getByText("This is step two")).toBeInTheDocument();
    await expect(content).toHaveAttribute("data-direction", "1");

    // Let step one finish leaving. Going back while it is still exiting
    // makes AnimatePresence turn the same node around instead of mounting a
    // fresh one, and a turned-around node never applies `initial`.
    await waitFor(
      async () => {
        await expect(
          canvas.queryByText("This is step one")
        ).not.toBeInTheDocument();
      },
      { timeout: 5000 }
    );

    // The direction must be right in the render that mounts the returning
    // step, not one render later: motion reads the slide-in side once, at
    // mount. Going back, step one enters from the left, so it is mounted
    // with a negative translateX. A direction that lagged a render would
    // have mounted it on the right instead.
    const readMountTransform = observeMountTransform(content as Element);
    await userEvent.click(canvas.getByRole("button", { name: /^back$/i }));
    await expect(content).toHaveAttribute("data-direction", "-1");
    await expect(canvas.getByText("This is step one")).toBeInTheDocument();

    const mountTransform = readMountTransform();
    await expect(mountTransform).not.toBeNull();
    const translateX = mountTransform?.match(TRANSLATE_X);
    await expect(Number(translateX?.[1])).toBeLessThan(0);
  },
};

// =============================================================================
// With Step Indicator
// =============================================================================
function StepIndicator() {
  const { value, totalSteps } = useStepper();
  return (
    <div className="mb-4 flex items-center justify-center gap-1.5">
      {Array.from({ length: totalSteps }).map((_, i) => (
        <div
          className={`h-1.5 rounded-full transition-[width,background-color] duration-(--duration-base) ease-(--ease-ks-out) ${
            i === value
              ? "w-6 bg-primary"
              : i < value
                ? "w-1.5 bg-primary/40"
                : "w-1.5 bg-muted"
          }`}
          key={i}
        />
      ))}
    </div>
  );
}

function StepIndicatorNav() {
  const { goNext, goPrevious, isFirst, isLast } = useStepper();
  return (
    <div className="mt-6 flex justify-between">
      <Button
        className="rounded-full px-5"
        disabled={isFirst}
        onClick={goPrevious}
        size="sm"
        variant="outline"
      >
        Back
      </Button>
      <Button
        className="rounded-full px-5"
        disabled={isLast}
        onClick={goNext}
        size="sm"
      >
        {isLast ? "Finish" : "Continue"}
      </Button>
    </div>
  );
}

function WithStepIndicatorDemo() {
  const [step, setStep] = useState(0);
  return (
    <div className="mx-auto w-full max-w-[550px] rounded-xl border p-6 shadow-sm">
      <Stepper onValueChange={setStep} value={step}>
        <StepIndicator />
        <StepperContent>
          <StepperStep>
            <h2 className="mb-2 font-semibold text-base">
              Welcome to Keystone
            </h2>
            <p className="text-muted-foreground text-sm">
              Keystone is a beautifully crafted component library that helps you
              build modern web applications faster.
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <Skeleton width={300} />
              <Skeleton width={240} />
              <Skeleton />
            </div>
          </StepperStep>
          <StepperStep>
            <h2 className="mb-2 font-semibold text-base">
              Set up your workspace
            </h2>
            <p className="text-muted-foreground text-sm">
              Configure your development environment. Choose your preferred
              package manager and framework.
            </p>
            <div className="mt-4 grid gap-3">
              <div className="grid gap-2">
                <Label htmlFor="workspace-name">Workspace name</Label>
                <Input id="workspace-name" placeholder="my-project" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="workspace-desc">Description</Label>
                <Input
                  id="workspace-desc"
                  placeholder="A brief description..."
                />
              </div>
            </div>
          </StepperStep>
          <StepperStep>
            <h2 className="mb-2 font-semibold text-base">
              You&apos;re all set!
            </h2>
            <p className="text-muted-foreground text-sm">
              Your workspace is ready. Start building your application with
              Keystone components.
            </p>
            <div className="mt-4 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Checkbox id="email-updates" />
                <Label className="font-normal text-sm" htmlFor="email-updates">
                  Send me product updates
                </Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox defaultChecked id="tips" />
                <Label className="font-normal text-sm" htmlFor="tips">
                  Send me tips and tutorials
                </Label>
              </div>
            </div>
          </StepperStep>
        </StepperContent>
        <StepIndicatorNav />
      </Stepper>
    </div>
  );
}

export const WithStepIndicator: Story = {
  name: "With Step Indicator",
  render: () => <WithStepIndicatorDemo />,
  parameters: {
    docs: {
      description: {
        story:
          "A step indicator (pill dots) built with `useStepper()` showing progress through the wizard. The active dot expands while completed dots use a muted fill. Each step has different content (text, form fields, checkboxes) to showcase the height animation.",
      },
    },
  },
};

// =============================================================================
// Controlled
// =============================================================================
function ControlledDemo() {
  const [step, setStep] = useState(0);

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex gap-2">
        {[0, 1, 2].map((i) => (
          <Button
            key={i}
            onClick={() => setStep(i)}
            size="sm"
            variant={step === i ? "default" : "outline"}
          >
            Step {i + 1}
          </Button>
        ))}
      </div>
      <div className="mx-auto w-full max-w-[550px] rounded-xl border p-6 shadow-sm">
        <Stepper onValueChange={setStep} value={step}>
          <StepperContent>
            <StepperStep>
              <h2 className="mb-2 font-semibold text-base">Account</h2>
              <p className="text-muted-foreground text-sm">
                Configure your account settings and preferences.
              </p>
              <div className="mt-5 flex flex-col gap-2">
                <Skeleton width={200} />
                <Skeleton width={300} />
              </div>
            </StepperStep>
            <StepperStep>
              <h2 className="mb-2 font-semibold text-base">Notifications</h2>
              <p className="text-muted-foreground text-sm">
                Choose how and when you want to be notified.
              </p>
              <div className="mt-5 flex flex-col gap-2">
                <Skeleton width={280} />
                <Skeleton width={200} />
                <Skeleton width={320} />
                <Skeleton width={180} />
              </div>
            </StepperStep>
            <StepperStep>
              <h2 className="mb-2 font-semibold text-base">Privacy</h2>
              <p className="text-muted-foreground text-sm">
                Manage your privacy and data sharing preferences.
              </p>
              <div className="mt-5 flex flex-col gap-2">
                <Skeleton width={240} />
                <Skeleton width={300} />
                <Skeleton width={160} />
              </div>
            </StepperStep>
          </StepperContent>
        </Stepper>
      </div>
      <p className="text-muted-foreground text-sm">
        Current step: <code>{step}</code> &middot; Click any button above to
        jump directly. Notice the slide direction changes based on whether
        you&apos;re going forward or backward.
      </p>
    </div>
  );
}

export const Controlled: Story = {
  render: () => <ControlledDemo />,
  parameters: {
    docs: {
      description: {
        story:
          "Navigate to any step directly using external controls. The Stepper automatically determines slide direction based on whether the target step is ahead or behind the current one.",
      },
    },
  },
};

// =============================================================================
// Motion
// =============================================================================

const TEST_ONLY: Story["tags"] = ["!dev", "!autodocs"];

/** Vitest's browser commands; absent when Storybook itself runs the play. */
interface RealCommands {
  emulateReducedMotion: (reduce: boolean) => Promise<void>;
}
const realCommands = () =>
  (globalThis as { __realCommands?: RealCommands }).__realCommands;

const frames = (count: number) =>
  new Promise<void>((resolve) => {
    const step = (left: number) =>
      left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1));
    step(count);
  });

function GrowingStepDemo() {
  const [step, setStep] = useState(0);
  const [details, setDetails] = useState(false);
  // motion reads the reduced-motion preference once, at mount; a remount
  // lets the play change it between checks.
  const [mount, setMount] = useState(0);
  return (
    <div className="mx-auto w-full max-w-[550px] rounded-xl border p-6 shadow-sm">
      <Button onClick={() => setMount((m) => m + 1)} size="sm" variant="ghost">
        Remount
      </Button>
      <Stepper key={mount} onValueChange={setStep} value={step}>
        <StepperContent>
          <StepperStep>
            <h2 className="mb-2 font-semibold text-base">Account</h2>
            <Button
              onClick={() => setDetails((open) => !open)}
              size="sm"
              variant="outline"
            >
              {details ? "Hide details" : "Show details"}
            </Button>
            {details ? <div className="mt-4 h-40 rounded-md bg-muted" /> : null}
          </StepperStep>
          <StepperStep>
            <h2 className="mb-2 font-semibold text-base">Profile</h2>
            <div className="mt-4 h-64 rounded-md bg-muted" />
          </StepperStep>
        </StepperContent>
        <StepperNav />
      </Stepper>
    </div>
  );
}

/**
 * The height glides only while a step change plays. A resize inside a step
 * follows the content at once, and under reduced motion a step change does
 * too, because a growing box moves everything below it.
 */
export const HeightGlidesOnlyBetweenSteps: Story = {
  tags: TEST_ONLY,
  render: () => <GrowingStepDemo />,
  play: async ({ canvasElement }) => {
    const commands = realCommands();
    if (!commands) {
      return;
    }
    const canvas = within(canvasElement);
    const content = () =>
      canvasElement.querySelector(
        '[data-slot="stepper-content"]'
      ) as HTMLElement;
    const gap = () => {
      const box = content();
      const inner = box.firstElementChild as HTMLElement;
      return Math.round(
        Math.abs(
          box.getBoundingClientRect().height -
            inner.getBoundingClientRect().height
        )
      );
    };
    const press = async (name: RegExp) => {
      await userEvent.click(canvas.getByRole("button", { name }));
      await frames(3);
    };

    // Inside a step: the box matches its content three frames later.
    await press(/^show details$/i);
    await expect(`grow: ${gap()}`).toBe("grow: 0");
    await press(/^hide details$/i);
    await expect(`shrink: ${gap()}`).toBe("shrink: 0");

    // A step change still glides, and settles.
    await press(/^continue$/i);
    await expect(gap()).toBeGreaterThan(0);
    await waitFor(() => expect(gap()).toBe(0), { timeout: 3000 });
    await press(/^back$/i);
    await waitFor(() => expect(gap()).toBe(0), { timeout: 3000 });

    // Under reduced motion a step change follows its content at once. The
    // media query reports the change at the next rendering step, so wait
    // for it before the remount reads the preference.
    await commands.emulateReducedMotion(true);
    try {
      await frames(2);
      await press(/^remount$/i);
      await press(/^continue$/i);
      await expect(`reduced: ${gap()}`).toBe("reduced: 0");
    } finally {
      await commands.emulateReducedMotion(false);
    }
  },
};
