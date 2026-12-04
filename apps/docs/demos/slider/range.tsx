"use client";

import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  SliderValue,
} from "@keystoneui/react/slider";
import { useId } from "react";

export default function SliderRange() {
  const id = useId();

  return (
    <Slider aria-labelledby={id} className="max-w-sm" defaultValue={[25, 75]}>
      {/* A longer, translated label keeps a gap from the value, and the
          value drops under it when the two no longer fit side by side. */}
      <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
        <span className="font-medium text-sm" id={id}>
          Price range
        </span>
        <SliderValue>
          {(formattedValues) => formattedValues.join(" – ")}
        </SliderValue>
      </div>
      <SliderControl>
        <SliderTrack>
          <SliderIndicator />
          <SliderThumb aria-label="Minimum price" index={0} />
          <SliderThumb aria-label="Maximum price" index={1} />
        </SliderTrack>
      </SliderControl>
    </Slider>
  );
}
