import { Questionnaire } from "@keystoneui/react/questionnaire";
import type { Meta, StoryObj } from "@storybook/react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import QuestionnaireCard from "../../docs/demos/questionnaire/card";
import QuestionnaireConditional from "../../docs/demos/questionnaire/conditional";
import QuestionnaireDefault from "../../docs/demos/questionnaire/default";
import QuestionnaireResume from "../../docs/demos/questionnaire/resume";
import QuestionnaireValidation from "../../docs/demos/questionnaire/validation";

const meta: Meta<typeof Questionnaire> = {
  title: "Components/Questionnaire",
  component: Questionnaire,
};

export default meta;
type Story = StoryObj<typeof Questionnaire>;

type Canvas = ReturnType<typeof within>;
type Role = "button" | "checkbox" | "radio" | "textbox";

// Accessible names go through these helpers rather than `name:` object
// literals, which lint:stories-demos would read as story names.
function find(canvas: Canvas, role: Role, label: string | RegExp) {
  return canvas.getByRole(role, { name: label });
}

function query(canvas: Canvas, role: Role, label: string | RegExp) {
  return canvas.queryByRole(role, { name: label });
}

function row(element: HTMLElement) {
  return element.closest('[data-slot="questionnaire-choice"]') as HTMLElement;
}

/**
 * An agent asks clarifying questions inside a chat. The play test answers the
 * whole flow from the keyboard: letter shortcuts, Enter to confirm, a typed
 * free-text answer, and Enter on it to send.
 */
export const Default: Story = {
  render: () => <QuestionnaireDefault />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const progress = canvas.getByRole("progressbar");
    await expect(progress).toHaveTextContent("Question 1 of 3");

    // Only the active question is painted; the others are hidden and inert.
    await expect(
      canvas.getByText("Which part should I refactor first?")
    ).toBeVisible();
    await expect(
      canvas.getByText("How should I verify the change?")
    ).not.toBeVisible();
    // A required first question shows no Back and no Skip.
    await expect(query(canvas, "button", "Back")).toBeNull();
    await expect(query(canvas, "button", "Skip")).toBeNull();

    // Continue without an answer: the error shows and focus lands on an answer.
    await userEvent.click(find(canvas, "button", "Continue"));
    const alert = canvas.getByRole("alert");
    await expect(alert).toBeVisible();
    await expect(alert).toHaveTextContent("Choose an answer to continue.");
    const payment = find(canvas, "radio", /Payment form/);
    await expect(payment).toHaveFocus();
    await expect(row(payment)).toHaveAttribute("data-invalid");

    // "B" picks the second answer; Enter on it confirms and moves on.
    await userEvent.keyboard("b");
    const summary = find(canvas, "radio", /Order summary/);
    await expect(summary).toBeChecked();
    await expect(row(summary)).toHaveAttribute("data-checked");
    await userEvent.keyboard("{Enter}");
    await expect(progress).toHaveTextContent("Question 2 of 3");
    await expect(
      canvas.getByText("How should I verify the change?")
    ).toBeVisible();

    // Multiple choice: two shortcuts toggle two checkboxes.
    await userEvent.keyboard("a");
    await userEvent.keyboard("c");
    await expect(find(canvas, "checkbox", "Unit tests")).toBeChecked();
    await expect(find(canvas, "checkbox", "Type check")).not.toBeChecked();
    await expect(find(canvas, "checkbox", "Visual review")).toBeChecked();
    await expect(find(canvas, "button", "Back")).toBeVisible();
    await expect(find(canvas, "button", "Skip")).toBeVisible();
    await userEvent.keyboard("{Enter}");

    // Free text on the last, optional question; Enter sends the answers.
    await expect(progress).toHaveTextContent("Question 3 of 3");
    await expect(find(canvas, "button", "Send answers")).toBeVisible();
    await expect(query(canvas, "button", "Continue")).toBeNull();
    const avoid = find(canvas, "textbox", "Anything to avoid");
    await userEvent.click(avoid);
    await userEvent.keyboard("the public API{Enter}");

    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "Starting on the refactor"
      )
    );
    await expect(
      canvas.getByText(
        "Order summary. Verify with Unit tests, Visual review. Avoid the public API"
      )
    ).toBeVisible();
  },
};

/** Skipping every optional question still submits. */
export const DefaultSkip: Story = {
  render: () => <QuestionnaireDefault />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(find(canvas, "radio", "Both"));
    await userEvent.click(find(canvas, "button", "Continue"));
    await userEvent.click(find(canvas, "button", "Skip"));
    await expect(canvas.getByRole("progressbar")).toHaveTextContent(
      "Question 3 of 3"
    );
    await userEvent.click(find(canvas, "button", "Skip"));
    await waitFor(() =>
      expect(canvas.getByText("Both. No checks")).toBeVisible()
    );
  },
};

/** Onboarding inside a Card, answered with number shortcuts. */
export const Card: Story = {
  render: () => <QuestionnaireCard />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    find(canvas, "radio", "Design").focus();
    await userEvent.keyboard("2");
    await expect(find(canvas, "radio", "Engineering")).toBeChecked();
    await userEvent.click(find(canvas, "button", "Continue"));
    await expect(canvas.getByRole("progressbar")).toHaveTextContent(
      "Question 2 of 2"
    );
    // Back is on the start side of the footer, the primary action at the end.
    const back = find(canvas, "button", "Back");
    const finish = find(canvas, "button", "Finish setup");
    await expect(back.getBoundingClientRect().left).toBeLessThan(
      finish.getBoundingClientRect().left
    );
    find(canvas, "radio", "Just me").focus();
    await userEvent.keyboard("1");
    await userEvent.click(finish);
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "Role: engineering. Team: solo."
    );
  },
};

/** An item that does not apply is disabled and leaves the flow. */
export const Conditional: Story = {
  render: () => <QuestionnaireConditional />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const progress = canvas.getByRole("progressbar");
    await expect(progress).toHaveTextContent("Question 1 of 2");
    await userEvent.click(find(canvas, "radio", "Cloud workspace"));
    await expect(progress).toHaveTextContent("Question 1 of 3");
    await userEvent.click(find(canvas, "button", "Continue"));
    await expect(canvas.getByText("Which cloud environment?")).toBeVisible();
    await userEvent.click(find(canvas, "radio", "Staging"));
    await userEvent.click(find(canvas, "button", "Continue"));
    await userEvent.click(find(canvas, "radio", "Before running commands"));
    await userEvent.click(find(canvas, "button", "Save plan"));
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "Runtime: cloud. Environment: staging. Approval: commands."
    );
  },
};

/** A rule that spans answers sends the user back to the item it fails. */
export const Validation: Story = {
  render: () => <QuestionnaireValidation />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(find(canvas, "radio", "Concise summary"));
    await userEvent.click(find(canvas, "button", "Continue"));
    await userEvent.click(find(canvas, "radio", "Public audience"));
    await userEvent.click(find(canvas, "button", "Save"));

    await expect(canvas.getByRole("progressbar")).toHaveTextContent(
      "Question 1 of 2"
    );
    const alert = canvas.getByRole("alert");
    await expect(alert).toHaveTextContent("Public answers need context.");
    await expect(alert).toBeVisible();

    await userEvent.click(find(canvas, "radio", "Complete answer"));
    await expect(canvas.queryByRole("alert")).toBeNull();
    await userEvent.click(find(canvas, "button", "Continue"));
    await userEvent.click(find(canvas, "button", "Save"));
    await expect(canvas.getByRole("status")).toHaveTextContent("Saved.");
  },
};

/** Saved answers reopen on the saved question, and reset returns to them. */
export const Resume: Story = {
  render: () => <QuestionnaireResume />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("progressbar")).toHaveTextContent(
      "Question 2 of 3"
    );
    const typecheck = find(canvas, "checkbox", "Run the type check");
    await waitFor(() => expect(typecheck).toBeChecked());
    await userEvent.click(typecheck);
    await expect(typecheck).not.toBeChecked();
    await userEvent.click(find(canvas, "button", "Back"));
    await expect(canvas.getByRole("progressbar")).toHaveTextContent(
      "Question 1 of 3"
    );

    await userEvent.click(find(canvas, "button", "Reset changes"));
    await expect(canvas.getByRole("progressbar")).toHaveTextContent(
      "Question 2 of 3"
    );
    await expect(find(canvas, "checkbox", "Run the type check")).toBeChecked();
  },
};
