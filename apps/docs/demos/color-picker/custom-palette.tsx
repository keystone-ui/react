"use client";

import { ColorPicker } from "@keystoneui/react/color-picker";

const BRAND = [
  { label: "Ink", value: "#18181b" },
  { label: "Ocean", value: "#0050ff" },
  { label: "Moss", value: "#4d7c0f" },
  { label: "Clay", value: "#c2410c" },
];

export default function ColorPickerCustomPalette() {
  return (
    <ColorPicker
      allowCustom={false}
      aria-label="Brand color"
      colors={BRAND}
      defaultValue="#0050ff"
    />
  );
}
