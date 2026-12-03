import { Trace } from "@keystoneui/react/trace";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { AgentSession } from "../../docs/demos/blocks/agent-01/agent-session";
import { AGENT_SESSION_AWAITING_APPROVAL } from "../../docs/demos/blocks/agent-01/agent-session-script";
import { AgentSourcesStep } from "../../docs/demos/blocks/agent-01/agent-steps";

/**
 * agent-01 is a block, not a component: it lives in the docs demos and
 * installs as a copy. These stories host its browser play tests: answering
 * the agent's questions from the keyboard, approving and denying a risky
 * command, stopping the agent, and the plan drawer on a phone.
 */
const meta = {
  title: "Blocks/Agent01",
  parameters: { layout: "fullscreen" },
  render: () => (
    <div className="h-[640px]">
      <AgentSession />
    </div>
  ),
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

type Canvas = ReturnType<typeof within>;
type Role = "button" | "form" | "group" | "radio";

// Accessible names go through these helpers rather than `name:` object
// literals, which lint:stories-demos would read as story names.
function find(canvas: Canvas, role: Role, label: string | RegExp) {
  return canvas.getByRole(role, { name: label });
}

function query(canvas: Canvas, role: Role, label: string | RegExp) {
  return canvas.queryByRole(role, { name: label });
}

const APPROVAL = /Run pnpm deploy --env staging\?/;

/** The scripted run takes several seconds of steps and streamed words. */
const RUN_TIMEOUT = { timeout: 20_000 };

/**
 * The plan's progress as the sidebar's bar reports it. The sidebar is always
 * rendered (CSS hides it below 1024px), so this reads the same at any width.
 */
function planProgress(canvasElement: HTMLElement) {
  return canvasElement
    .querySelector('aside [role="progressbar"]')
    ?.getAttribute("aria-valuetext");
}

/** Vitest's tester page; absent when Storybook runs the play. */
interface RealPage {
  viewport: (width: number, height: number) => Promise<void>;
}
const realPage = () => (globalThis as { __realPage?: RealPage }).__realPage;

/**
 * Runs `check` with the tester frame at `width`, then restores its size.
 * Under Storybook, where the frame cannot be resized, it runs at the
 * window's own width.
 */
async function atWidth(
  width: number,
  height: number,
  check: () => Promise<void>
) {
  const page = realPage();
  if (!page) {
    await check();
    return;
  }
  const before = { height: window.innerHeight, width: window.innerWidth };
  try {
    await page.viewport(width, height);
    await waitFor(() =>
      expect(document.documentElement.clientWidth).toBe(width)
    );
    await check();
  } finally {
    await page.viewport(before.width, before.height);
  }
}

/** Opens a finished step and checks its output shows `text`. */
async function openStep(canvas: Canvas, label: RegExp, text: string) {
  const trigger = find(canvas, "button", label);
  await userEvent.click(trigger);
  await waitFor(() => expect(trigger).toHaveAttribute("aria-expanded", "true"));
  const panelId = trigger.getAttribute("aria-controls") ?? "";
  await waitFor(() => expect(document.getElementById(panelId)).toBeVisible());
  await expect(document.getElementById(panelId)?.textContent).toContain(text);
}

function AwaitingApproval() {
  return (
    <div className="h-[640px]">
      <AgentSession initialSession={AGENT_SESSION_AWAITING_APPROVAL} />
    </div>
  );
}

/**
 * The agent's questions, answered from the keyboard alone: a letter picks
 * an answer, Enter moves on, and Enter on the last question sends. The
 * answers become your message and the agent works until it asks to deploy.
 */
export const AnswerQuestionsWithKeyboard: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const questions = find(canvas, "form", "Questions from the agent");
    const form = within(questions);
    await expect(form.getByRole("progressbar")).toHaveTextContent(
      "Question 1 of 2"
    );
    await expect(canvas.getByText("Waiting for your answers")).toBeVisible();

    find(form, "radio", /Cache the formatter/).focus();
    await userEvent.keyboard("b");
    await expect(find(form, "radio", /Format on the server/)).toBeChecked();
    await userEvent.keyboard("a");
    await expect(find(form, "radio", /Cache the formatter/)).toBeChecked();
    await userEvent.keyboard("{Enter}");
    await expect(form.getByRole("progressbar")).toHaveTextContent(
      "Question 2 of 2"
    );

    await userEvent.keyboard("a");
    await expect(find(form, "radio", "Yes, add it")).toBeChecked();
    await userEvent.keyboard("{Enter}");

    // The answers are your message; the questions are gone.
    await waitFor(() =>
      expect(
        canvas.getByText("Cache the formatter. Add the benchmark to CI.")
      ).toBeVisible()
    );
    await expect(query(canvas, "form", "Questions from the agent")).toBeNull();
    await expect(find(canvas, "button", "Stop")).toBeVisible();
    await waitFor(() => expect(canvas.getByText("Thinking")).toBeVisible());

    // It edits, tests and stops to ask before the deploy.
    await waitFor(
      () => expect(find(canvas, "group", APPROVAL)).toBeVisible(),
      RUN_TIMEOUT
    );
    await expect(
      canvas.getByText("Edited .github/workflows/ci.yml")
    ).toBeInTheDocument();
    await expect(canvas.getByText("Ran pnpm test checkout")).toBeVisible();
    await expect(find(canvas, "button", "Send")).toBeInTheDocument();
    await expect(canvas.getByText("Waiting for your approval")).toBeVisible();
  },
};

/**
 * The edits follow the answer: "Both" edits the formatter and the cart API,
 * and with no benchmark the CI file is left alone.
 */
export const EditsFollowTheAnswer: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const questions = within(find(canvas, "form", "Questions from the agent"));
    await userEvent.click(find(questions, "radio", /Both/));
    await userEvent.click(find(questions, "button", "Continue"));
    await userEvent.click(find(questions, "radio", "Not now"));
    await userEvent.click(find(questions, "button", "Send answers"));

    await expect(
      canvas.getByText("Both. No benchmark for now.")
    ).toBeInTheDocument();
    await waitFor(
      () => expect(find(canvas, "group", APPROVAL)).toBeVisible(),
      RUN_TIMEOUT
    );
    await expect(
      canvas.getByText("Edited src/cart/price-format.ts")
    ).toBeInTheDocument();
    await expect(
      canvas.getByText("Edited src/api/cart.ts")
    ).toBeInTheDocument();
    await expect(canvas.queryByText(/ci\.yml/)).toBeNull();
  },
};

/**
 * Deny comes before Approve. Approving runs the command, which reports its
 * output, and the plan completes.
 */
export const ApproveDeploy: Story = {
  render: () => <AwaitingApproval />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const request = within(find(canvas, "group", APPROVAL));
    // Deny first, Approve (the primary action) last.
    await expect(
      request.getAllByRole("button").map((button) => button.textContent)
    ).toEqual(["Deny", "Approve"]);
    const approve = find(request, "button", "Approve");
    await expect(planProgress(canvasElement)).toBe("5 of 6 steps done");

    await userEvent.click(approve);
    await expect(query(canvas, "group", APPROVAL)).toBeNull();
    await expect(
      canvas.getByText("Running pnpm deploy --env staging")
    ).toBeVisible();

    await waitFor(
      () =>
        expect(canvas.getByText(/^Deployed to staging\./)).toBeInTheDocument(),
      RUN_TIMEOUT
    );
    await expect(
      canvas.getByText("Ran pnpm deploy --env staging")
    ).toBeVisible();
    await waitFor(
      () => expect(find(canvas, "button", "Send")).toBeInTheDocument(),
      RUN_TIMEOUT
    );
    await expect(planProgress(canvasElement)).toBe("6 of 6 steps done");
    await expect(canvas.getByText("Done")).toBeVisible();
  },
};

/** Denying never runs the command; the agent says what it left in place. */
export const DenyDeploy: Story = {
  render: () => <AwaitingApproval />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const request = within(find(canvas, "group", APPROVAL));
    await userEvent.click(find(request, "button", "Deny"));

    await expect(query(canvas, "group", APPROVAL)).toBeNull();
    await expect(
      canvas.getByText("Denied pnpm deploy --env staging")
    ).toBeVisible();
    await waitFor(
      () =>
        expect(canvas.getByText(/I left staging alone/)).toBeInTheDocument(),
      RUN_TIMEOUT
    );
    await expect(
      canvas.queryByText("Ran pnpm deploy --env staging")
    ).toBeNull();
    await expect(planProgress(canvasElement)).toBe("5 of 6 steps done");
  },
};

/** Stop halts the run: running work is marked stopped and nothing follows. */
export const StopTheAgent: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const questions = within(find(canvas, "form", "Questions from the agent"));
    await userEvent.click(find(questions, "radio", /Cache the formatter/));
    await userEvent.click(find(questions, "button", "Continue"));
    await userEvent.click(find(questions, "button", "Skip"));

    await waitFor(() => expect(canvas.getByText("Thinking")).toBeVisible());
    await userEvent.click(find(canvas, "button", "Stop"));

    await expect(canvas.getByText("You stopped the agent")).toBeVisible();
    await expect(find(canvas, "button", "Send")).toBeInTheDocument();
    await expect(canvas.queryByText("Thinking")).toBeNull();
    await expect(canvas.getByText("Thought for 3s")).toBeVisible();

    // Nothing more arrives after the stop.
    await new Promise((resolve) => setTimeout(resolve, 2500));
    await expect(canvas.queryByText(/Editing|Edited/)).toBeNull();
    await expect(query(canvas, "group", APPROVAL)).toBeNull();
  },
};

/** On a phone the plan opens in a drawer from the header. */
export const PlanDrawer: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await atWidth(414, 896, async () => {
      const trigger = find(canvas, "button", /Plan 2\/6/);
      // Under Storybook on a wide window the plan is in the sidebar and the
      // trigger is hidden, so there is no drawer to open.
      if (!trigger.checkVisibility()) {
        return;
      }
      await userEvent.click(trigger);

      const drawer = await waitFor(() =>
        within(document.body).getByRole("dialog")
      );
      const plan = within(drawer);
      await expect(plan.getByText("Plan")).toBeVisible();
      await expect(plan.getByRole("progressbar")).toHaveAttribute(
        "aria-valuetext",
        "2 of 6 steps done"
      );
      await expect(plan.getByText("Agree on a fix")).toBeVisible();
      await userEvent.keyboard("{Escape}");
      await waitFor(() =>
        expect(within(document.body).queryByRole("dialog")).toBeNull()
      );
    });
  },
};

/**
 * At 360px nothing is wider than the screen; from 1024px the plan moves
 * out of the drawer into a sidebar.
 */
export const PhoneWidth: Story = {
  render: () => <AwaitingApproval />,
  play: async ({ canvasElement }) => {
    if (!realPage()) {
      return;
    }
    const canvas = within(canvasElement);
    const overflowing = () =>
      Array.from(canvasElement.querySelectorAll<HTMLElement>("*"))
        .filter((el) => el.getBoundingClientRect().right > 360.5)
        .map((el) => el.dataset.slot ?? el.tagName);

    await atWidth(360, 740, async () => {
      await expect(overflowing()).toEqual([]);
      await expect(find(canvas, "button", "Approve")).toBeVisible();
      await expect(find(canvas, "button", /Plan 5\/6/)).toBeVisible();

      // Open a command's output and an edit's diff: the code wraps rather
      // than pushing the screen wider.
      await openStep(canvas, /Ran pnpm test checkout/, "42 passed (42)");
      await openStep(
        canvas,
        /Edited src\/cart\/price-format\.ts/,
        "formatterFor(locale, currency)"
      );
      await expect(overflowing()).toEqual([]);
    });

    await atWidth(1280, 800, async () => {
      // The drawer trigger is display: none, so it leaves the a11y tree.
      await waitFor(() =>
        expect(query(canvas, "button", /Plan 5\/6/)).toBeNull()
      );
      await expect(
        canvas.getByRole("complementary", { name: /Plan/ })
      ).toBeVisible();
    });
  },
};

/** Source URLs come from the model; only http: and https: become links. */
const UNSAFE_SOURCES = [
  { title: "A safe page", url: "https://example.com/guide" },
  { title: "A script URL", url: "javascript:alert(1)" },
  { title: "A data URL", url: "data:text/html,<script>alert(1)</script>" },
  { title: "Not a URL", url: "see the docs" },
];

/**
 * A `javascript:` or `data:` source URL, or one that does not parse, shows
 * its title as text with no link.
 */
export const UnsafeSourceUrls: Story = {
  render: () => (
    <div className="p-6">
      <Trace>
        <AgentSourcesStep
          part={{ id: "sources", kind: "sources", sources: UNSAFE_SOURCES }}
        />
      </Trace>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(find(canvas, "button", "Used 4 sources"));
    await waitFor(() => expect(canvas.getByText("A data URL")).toBeVisible());

    const links = canvas.getAllByRole("link");
    await expect(links).toHaveLength(1);
    await expect(links[0]).toHaveAttribute("href", "https://example.com/guide");
    const unlinked = ["A script URL", "A data URL", "Not a URL"].map((title) =>
      canvas.getByText(title).closest("a")
    );
    await expect(unlinked).toEqual([null, null, null]);
    await expect(
      canvasElement.querySelectorAll("a:not([href^='https:'])")
    ).toHaveLength(0);
  },
};
