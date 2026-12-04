"use client";

import { DateInput } from "@keystoneui/react/date-input";
import { Field, FieldGroup, FieldLabel } from "@keystoneui/react/field";

export default function DateInputRange() {
  return (
    // Side by side while each date keeps 9rem; below that (a phone at 200%
    // text) "To" wraps under "From".
    <FieldGroup className="flex-row flex-wrap items-end">
      <Field className="min-w-36 flex-1">
        <FieldLabel htmlFor="date-from">From</FieldLabel>
        <DateInput id="date-from" />
      </Field>
      <Field className="min-w-36 flex-1">
        <FieldLabel htmlFor="date-to">To</FieldLabel>
        <DateInput id="date-to" />
      </Field>
    </FieldGroup>
  );
}
