"use client";

import { IconPicker, IconPickerValue } from "@keystoneui/react/icon-picker";
import { useState } from "react";

export default function IconPickerDefault() {
  const [value, setValue] = useState<string | null>("rocket blue");

  return (
    <div className="flex flex-col gap-3">
      <p className="flex items-center gap-2 text-sm">
        <IconPickerValue fallback="No icon" value={value} />
        <code className="text-muted-foreground">{value ?? "null"}</code>
      </p>
      <IconPicker
        className="rounded-lg border"
        onValueChange={setValue}
        value={value}
      />
    </div>
  );
}
