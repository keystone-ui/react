import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSkip,
  QuestionnaireSubmit,
  QuestionnaireTitle,
} from "./questionnaire";

const ITEMS = [
  {
    name: "scope",
    required: true,
    choices: [{ value: "bug" }, { value: "feature" }],
  },
  {
    name: "signals",
    required: false,
    choices: [{ value: "tests" }, { value: "docs" }],
  },
  { name: "notes", required: false },
] as const;

type Payload = Record<string, unknown>;

function Flow({
  onSubmit,
  size,
  shortcuts,
}: {
  onSubmit?: (payload: Payload) => void;
  size?: "sm" | "default";
  shortcuts?: "letters" | "numbers";
}) {
  return (
    <Questionnaire
      items={ITEMS}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        onSubmit?.({
          scope: data.get("scope"),
          signals: data.getAll("signals"),
          notes: data.get("notes"),
        });
      }}
      shortcuts={shortcuts}
      size={size}
    >
      <QuestionnaireProgress />
      <QuestionnaireItem data-testid="scope" name="scope" required>
        <QuestionnaireTitle>What should the agent fix?</QuestionnaireTitle>
        <QuestionnaireDescription>Pick one.</QuestionnaireDescription>
        <QuestionnaireChoices>
          <QuestionnaireChoice value="bug">A bug</QuestionnaireChoice>
          <QuestionnaireChoice value="feature">A feature</QuestionnaireChoice>
        </QuestionnaireChoices>
        <QuestionnaireError />
      </QuestionnaireItem>
      <QuestionnaireItem multiple data-testid="signals" name="signals">
        <QuestionnaireTitle>Which checks should run?</QuestionnaireTitle>
        <QuestionnaireChoices>
          <QuestionnaireChoice value="tests">Tests</QuestionnaireChoice>
          <QuestionnaireChoice value="docs">Docs</QuestionnaireChoice>
        </QuestionnaireChoices>
      </QuestionnaireItem>
      <QuestionnaireItem data-testid="notes" name="notes">
        <QuestionnaireTitle>Anything else?</QuestionnaireTitle>
        <QuestionnaireInput aria-label="Notes" />
      </QuestionnaireItem>
      <QuestionnaireActions>
        <QuestionnairePrevious />
        <QuestionnaireSkip />
        <QuestionnaireNext />
        <QuestionnaireSubmit />
      </QuestionnaireActions>
    </Questionnaire>
  );
}

function slot(name: string) {
  return document.querySelector(`[data-slot="${name}"]`) as HTMLElement;
}

function item(name: string) {
  return document.querySelector(
    `[data-slot="questionnaire-item"][data-testid="${name}"]`
  ) as HTMLFieldSetElement;
}

function button(name: string) {
  return slot(`questionnaire-${name}`) as HTMLButtonElement;
}

describe("Questionnaire", () => {
  it("renders every part with its data-slot", () => {
    render(<Flow />);
    for (const name of [
      "questionnaire",
      "questionnaire-progress",
      "questionnaire-item",
      "questionnaire-title",
      "questionnaire-description",
      "questionnaire-choices",
      "questionnaire-choice",
      "questionnaire-choice-input",
      "questionnaire-choice-indicator",
      "questionnaire-choice-label",
      "questionnaire-input",
      "questionnaire-error",
      "questionnaire-actions",
      "questionnaire-previous",
      "questionnaire-skip",
      "questionnaire-next",
      "questionnaire-submit",
    ]) {
      expect(slot(name), name).not.toBeNull();
    }
    expect(slot("questionnaire").tagName).toBe("FORM");
    expect(item("scope").tagName).toBe("FIELDSET");
    expect(slot("questionnaire-title").tagName).toBe("LEGEND");
  });

  it("shows one item at a time with Keystone labels on the actions", () => {
    render(<Flow />);
    expect(screen.getByRole("progressbar")).toHaveTextContent(
      "Question 1 of 3"
    );
    expect(item("scope")).toHaveAttribute("data-active");
    expect(item("signals").hidden).toBe(true);
    expect(item("notes").hidden).toBe(true);
    // First item is required: Back and Skip are hidden, Continue is visible.
    expect(button("previous").hidden).toBe(true);
    expect(button("skip").hidden).toBe(true);
    expect(button("next")).toHaveTextContent("Continue");
    expect(button("previous")).toHaveTextContent("Back");
  });

  it("blocks Continue on an unanswered required item and focuses an answer", async () => {
    const user = userEvent.setup();
    render(<Flow />);

    await user.click(button("next"));

    expect(item("scope")).toHaveAttribute("aria-invalid", "true");
    const error = slot("questionnaire-error");
    expect(error.hidden).toBe(false);
    expect(error).toHaveAttribute("role", "alert");
    expect(error).toHaveTextContent("Choose an answer to continue.");
    expect(document.activeElement).toBe(
      screen.getByRole("radio", { name: "A bug" })
    );
    expect(item("scope")).toHaveAttribute("data-active");

    await user.click(screen.getByRole("radio", { name: "A feature" }));
    expect(item("scope")).not.toHaveAttribute("aria-invalid");
    expect(error.hidden).toBe(true);
  });

  it("navigates forward and back, keeping answers", async () => {
    const user = userEvent.setup();
    render(<Flow />);

    await user.click(screen.getByRole("radio", { name: "A bug" }));
    await user.click(button("next"));

    expect(screen.getByRole("progressbar")).toHaveTextContent(
      "Question 2 of 3"
    );
    expect(item("signals")).toHaveAttribute("data-active");
    // Successful navigation moves focus to the new item.
    expect(document.activeElement).toBe(item("signals"));
    expect(button("previous").hidden).toBe(false);
    expect(button("skip").hidden).toBe(false);

    await user.click(button("previous"));
    expect(item("scope")).toHaveAttribute("data-active");
    expect(screen.getByRole("radio", { name: "A bug" })).toBeChecked();
  });

  it("marks a checked choice and draws a radio or a checkbox indicator", async () => {
    const user = userEvent.setup();
    render(<Flow />);

    const bug = screen.getByRole("radio", { name: "A bug" });
    await user.click(bug);
    const row = bug.closest('[data-slot="questionnaire-choice"]');
    expect(row).toHaveAttribute("data-checked");
    expect(row).toHaveAttribute("data-type", "radio");

    const tests = screen.getByRole("checkbox", { hidden: true, name: "Tests" });
    expect(tests.closest('[data-slot="questionnaire-choice"]')).toHaveAttribute(
      "data-type",
      "checkbox"
    );
  });

  it("submits the answers as FormData, including a skip", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Flow onSubmit={onSubmit} />);

    await user.click(screen.getByRole("radio", { name: "A feature" }));
    await user.click(button("next"));
    await user.click(screen.getByRole("checkbox", { name: "Tests" }));
    await user.click(screen.getByRole("checkbox", { name: "Docs" }));
    await user.click(button("next"));

    expect(button("submit").hidden).toBe(false);
    expect(button("next").hidden).toBe(true);
    await user.type(screen.getByRole("textbox", { name: "Notes" }), "Be brief");
    await user.click(button("submit"));

    expect(onSubmit).toHaveBeenCalledWith({
      scope: "feature",
      signals: ["tests", "docs"],
      notes: "Be brief",
    });
  });

  it("records a skipped optional item and submits after skipping the last one", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Flow onSubmit={onSubmit} />);

    await user.click(screen.getByRole("radio", { name: "A bug" }));
    await user.click(button("next"));
    await user.click(button("skip"));
    expect(item("signals")).toHaveAttribute("data-status", "skipped");
    expect(item("notes")).toHaveAttribute("data-active");

    // Skipping the final item submits on a microtask.
    await user.click(button("skip"));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce());
    expect(onSubmit).toHaveBeenCalledWith({
      scope: "bug",
      signals: [],
      notes: null,
    });
  });

  it("does not submit while a required item is unanswered", async () => {
    const onSubmit = vi.fn();
    render(<Flow onSubmit={onSubmit} />);

    await act(async () => {
      slot("questionnaire").dispatchEvent(
        new Event("submit", { bubbles: true, cancelable: true })
      );
    });

    expect(onSubmit).not.toHaveBeenCalled();
    expect(item("scope")).toHaveAttribute("aria-invalid", "true");
  });

  it("drops a disabled item from the progress, navigation and payload", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    function Conditional() {
      const [runtime, setRuntime] = React.useState("local");
      const items = React.useMemo(
        () => [
          { name: "runtime", required: true },
          {
            name: "environment",
            required: true,
            disabled: runtime !== "cloud",
          },
          { name: "approval", required: true },
        ],
        [runtime]
      );
      return (
        <Questionnaire
          items={items}
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit(Object.fromEntries(new FormData(event.currentTarget)));
          }}
        >
          <QuestionnaireProgress />
          <QuestionnaireItem data-testid="runtime" name="runtime" required>
            <QuestionnaireTitle>Where?</QuestionnaireTitle>
            <QuestionnaireChoices>
              <QuestionnaireChoice
                checked={runtime === "local"}
                onChange={() => setRuntime("local")}
                value="local"
              >
                Local
              </QuestionnaireChoice>
              <QuestionnaireChoice
                checked={runtime === "cloud"}
                onChange={() => setRuntime("cloud")}
                value="cloud"
              >
                Cloud
              </QuestionnaireChoice>
            </QuestionnaireChoices>
          </QuestionnaireItem>
          <QuestionnaireItem
            disabled={runtime !== "cloud"}
            data-testid="environment"
            name="environment"
            required
          >
            <QuestionnaireTitle>Which environment?</QuestionnaireTitle>
            <QuestionnaireChoices>
              <QuestionnaireChoice defaultChecked value="preview">
                Preview
              </QuestionnaireChoice>
            </QuestionnaireChoices>
          </QuestionnaireItem>
          <QuestionnaireItem data-testid="approval" name="approval" required>
            <QuestionnaireTitle>Approval?</QuestionnaireTitle>
            <QuestionnaireChoices>
              <QuestionnaireChoice value="always">Always</QuestionnaireChoice>
            </QuestionnaireChoices>
          </QuestionnaireItem>
          <QuestionnaireActions>
            <QuestionnairePrevious />
            <QuestionnaireNext />
            <QuestionnaireSubmit />
          </QuestionnaireActions>
        </Questionnaire>
      );
    }

    render(<Conditional />);
    expect(screen.getByRole("progressbar")).toHaveTextContent(
      "Question 1 of 2"
    );

    await user.click(screen.getByRole("radio", { name: "Cloud" }));
    expect(screen.getByRole("progressbar")).toHaveTextContent(
      "Question 1 of 3"
    );

    await user.click(screen.getByRole("radio", { name: "Local" }));
    await user.click(button("next"));
    expect(item("approval")).toHaveAttribute("data-active");
    await user.click(screen.getByRole("radio", { name: "Always" }));
    await user.click(button("submit"));

    // A disabled fieldset's controls are not part of the form data.
    expect(onSubmit).toHaveBeenCalledWith({
      runtime: "local",
      approval: "always",
    });
  });

  it("shows an external error with `invalid` and returns to the item", async () => {
    const user = userEvent.setup();
    render(
      <Questionnaire items={[{ name: "detail", required: true }]}>
        <QuestionnaireItem invalid data-testid="detail" name="detail" required>
          <QuestionnaireTitle>Detail</QuestionnaireTitle>
          <QuestionnaireChoices>
            <QuestionnaireChoice value="summary">Summary</QuestionnaireChoice>
          </QuestionnaireChoices>
          <QuestionnaireError>
            Public answers need more context.
          </QuestionnaireError>
        </QuestionnaireItem>
      </Questionnaire>
    );
    expect(slot("questionnaire-error")).toHaveTextContent(
      "Public answers need more context."
    );
    expect(slot("questionnaire-error").hidden).toBe(false);
    const summary = screen.getByRole("radio", { name: "Summary" });
    expect(summary).toHaveAttribute("aria-invalid", "true");
    await user.click(summary);
    expect(
      summary.closest('[data-slot="questionnaire-choice"]')
    ).toHaveAttribute("data-invalid");
  });

  it("selects an answer with a letter shortcut and confirms with Enter", async () => {
    const user = userEvent.setup();
    render(<Flow shortcuts="letters" />);

    const shortcuts = document.querySelectorAll(
      '[data-slot="questionnaire-choice-shortcut"]'
    );
    // The hint renders as a Kbd.
    expect(shortcuts[0]?.tagName).toBe("KBD");
    expect(shortcuts[0]).toHaveTextContent("A");

    screen.getByRole("radio", { name: "A bug" }).focus();
    await user.keyboard("b");
    expect(screen.getByRole("radio", { name: "A feature" })).toBeChecked();
    await user.keyboard("{Enter}");
    expect(item("signals")).toHaveAttribute("data-active");
  });

  it("passes size to the input and the navigation buttons", () => {
    render(<Flow size="sm" />);
    expect(slot("questionnaire")).toHaveAttribute("data-size", "sm");
    expect(slot("questionnaire-input")).toHaveAttribute("data-size", "sm");
    expect(button("next")).toHaveAttribute("data-size", "sm");
    expect(button("next").className).toContain("h-(--ks-control-sm,2rem)");
  });

  it("lets a navigation button override size and variant", () => {
    render(
      <Questionnaire items={[{ name: "a" }]}>
        <QuestionnaireItem data-testid="a" name="a">
          <QuestionnaireTitle>A</QuestionnaireTitle>
        </QuestionnaireItem>
        <QuestionnaireSubmit size="lg" variant="secondary">
          Send
        </QuestionnaireSubmit>
      </Questionnaire>
    );
    expect(button("submit")).toHaveAttribute("data-size", "lg");
    expect(button("submit")).toHaveAttribute("data-variant", "secondary");
    expect(button("submit")).toHaveTextContent("Send");
  });
});

describe("Questionnaire server rendering", () => {
  it("renders the active item, progress and actions into the HTML", () => {
    const html = renderToString(<Flow />);
    const container = document.createElement("div");
    container.innerHTML = html;

    expect(
      container.querySelector('[data-slot="questionnaire-progress"]')
    ).toHaveTextContent("Question 1 of 3");
    expect(
      container.querySelector('[data-testid="scope"]')?.hasAttribute("hidden")
    ).toBe(false);
    expect(
      container.querySelector('[data-testid="signals"]')?.hasAttribute("hidden")
    ).toBe(true);
    expect(
      container
        .querySelector('[data-slot="questionnaire-next"]')
        ?.hasAttribute("hidden")
    ).toBe(false);
  });

  it("hydrates without a mismatch", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    container.innerHTML = renderToString(<Flow shortcuts="letters" />);
    const before = container.innerHTML;

    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    const onRecoverableError = vi.fn();
    let root: ReturnType<typeof hydrateRoot> | undefined;
    await act(async () => {
      root = hydrateRoot(container, <Flow shortcuts="letters" />, {
        onRecoverableError,
      });
    });

    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(consoleError).not.toHaveBeenCalled();
    expect(
      container.querySelector('[data-slot="questionnaire-progress"]')?.outerHTML
    ).toBe(
      (() => {
        const snapshot = document.createElement("div");
        snapshot.innerHTML = before;
        return snapshot.querySelector('[data-slot="questionnaire-progress"]')
          ?.outerHTML;
      })()
    );

    consoleError.mockRestore();
    act(() => root?.unmount());
    container.remove();
  });
});
