---
"@keystoneui/react": minor
---

New `Questionnaire` component for asking one question at a time.

- New `Questionnaire` component (`@keystoneui/react/questionnaire`): a multi-step form that asks one question at a time, for an agent's clarifying questions in a chat or an onboarding flow. Items can be single choice, multiple choice or free text, required or skippable, and can be disabled when an earlier answer makes them irrelevant.
- The root is a native `<form>`, so answers are read with `FormData` in `onSubmit`. Continue and Submit validate the active item, and an `invalid` item shows your own error message.
- Keyboard: Enter confirms an answer, letter or number shortcuts pick one (shown in a `Kbd`), and the arrow keys move between answers.
- `size="sm"` puts the buttons, the text input and the choice rows on the 32px rung for dense screens. Pass `items` to server-render the active question, the progress and the actions.
- Adds `@shadcn/react` (pinned to 0.3.1) as a dependency, which provides the headless behavior.
