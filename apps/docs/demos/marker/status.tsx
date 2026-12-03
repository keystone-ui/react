"use client";

import { Marker, MarkerContent, MarkerIcon } from "@keystoneui/react/marker";
import { Spinner } from "@keystoneui/react/spinner";

export default function MarkerStatus() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-8">
      <Marker role="status">
        <MarkerIcon>
          <Spinner />
        </MarkerIcon>
        <MarkerContent className="ks-shimmer">Thinking</MarkerContent>
      </Marker>
      <Marker role="status" variant="separator">
        <MarkerContent className="ks-shimmer">
          Waiting for a person
        </MarkerContent>
      </Marker>
    </div>
  );
}
