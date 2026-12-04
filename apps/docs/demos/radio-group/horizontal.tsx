"use client";

import { Label } from "@keystoneui/react/label";
import { RadioGroup, RadioGroupItem } from "@keystoneui/react/radio-group";

export default function RadioGroupHorizontal() {
  return (
    <RadioGroup
      className="flex flex-wrap gap-x-6 gap-y-3"
      defaultValue="comfortable"
    >
      <div className="flex items-start gap-2">
        <RadioGroupItem id="h-r1" value="default" />
        <Label className="wrap-anywhere" htmlFor="h-r1">
          Default
        </Label>
      </div>
      <div className="flex items-start gap-2">
        <RadioGroupItem id="h-r2" value="comfortable" />
        <Label className="wrap-anywhere" htmlFor="h-r2">
          Comfortable
        </Label>
      </div>
      <div className="flex items-start gap-2">
        <RadioGroupItem id="h-r3" value="compact" />
        <Label className="wrap-anywhere" htmlFor="h-r3">
          Compact
        </Label>
      </div>
    </RadioGroup>
  );
}
