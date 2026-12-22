"use client";

import { Card, CardContent } from "@keystoneui/react/card";
import { Checkbox } from "@keystoneui/react/checkbox";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@keystoneui/react/field";

const options = [
  { label: "Social Media", value: "social-media" },
  { label: "Search Engine", value: "search-engine" },
  { label: "Referral", value: "referral" },
  { label: "Other", value: "other" },
];

export default function CheckboxPillGroup() {
  return (
    <Card className="w-full max-w-lg py-4 shadow-none">
      <CardContent className="px-4">
        <form>
          <FieldGroup>
            <FieldSet className="gap-4">
              <FieldLegend>How did you hear about us?</FieldLegend>
              <FieldDescription>
                Select the option that best describes how you heard about us.
              </FieldDescription>
              <FieldGroup className="flex flex-row flex-wrap gap-2">
                {options.map((option) => (
                  <FieldLabel
                    className="w-fit! rounded-full!"
                    htmlFor={option.value}
                    key={option.value}
                  >
                    <Field
                      className="gap-1.5 overflow-hidden px-3! py-1.5! transition-[padding] duration-(--duration-fast) ease-(--ease-ks-out) group-has-data-checked/field-label:px-2!"
                      orientation="horizontal"
                    >
                      {/* Unchecked, -ms-5.5 pulls back the box (size-4) and the gap (gap-1.5), so it takes no width and the title keeps its own. */}
                      <Checkbox
                        className="-ms-5.5 -translate-x-2 rounded-full transition-[margin,translate] duration-(--duration-fast) ease-(--ease-ks-out) data-checked:ms-0 data-checked:translate-x-0 rtl:translate-x-2"
                        defaultChecked={option.value === "social-media"}
                        id={option.value}
                        value={option.value}
                      />
                      <FieldTitle>{option.label}</FieldTitle>
                    </Field>
                  </FieldLabel>
                ))}
              </FieldGroup>
            </FieldSet>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
