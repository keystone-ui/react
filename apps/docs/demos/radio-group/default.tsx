"use client";

import { Label } from "@keystoneui/react/label";
import { RadioGroup, RadioGroupItem } from "@keystoneui/react/radio-group";

export default function RadioGroupDefault() {
  return (
    <RadioGroup defaultValue="comfortable">
      {/* items-start keeps the radio beside the first line of a label that
          wraps; wrap-anywhere lets a long word wrap instead of widening the row. */}
      <div className="flex items-start gap-3">
        <RadioGroupItem id="r1" value="default" />
        <Label className="wrap-anywhere" htmlFor="r1">
          Default
        </Label>
      </div>
      <div className="flex items-start gap-3">
        <RadioGroupItem id="r2" value="comfortable" />
        <Label className="wrap-anywhere" htmlFor="r2">
          Comfortable
        </Label>
      </div>
      <div className="flex items-start gap-3">
        <RadioGroupItem id="r3" value="compact" />
        <Label className="wrap-anywhere" htmlFor="r3">
          Compact
        </Label>
      </div>
    </RadioGroup>
  );
}
