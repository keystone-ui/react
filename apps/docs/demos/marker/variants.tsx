"use client";

import { Marker, MarkerContent } from "@keystoneui/react/marker";

export default function MarkerVariants() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-8">
      <Marker>
        <MarkerContent>
          A default marker for a note in the thread.
        </MarkerContent>
      </Marker>
      <Marker variant="separator">
        <MarkerContent>Yesterday</MarkerContent>
      </Marker>
      <Marker variant="border">
        <MarkerContent>A border marker closes off a section.</MarkerContent>
      </Marker>
    </div>
  );
}
