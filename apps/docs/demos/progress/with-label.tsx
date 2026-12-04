"use client";

import {
  Progress,
  ProgressIndicator,
  ProgressLabel,
  ProgressTrack,
  ProgressValue,
} from "@keystoneui/react/progress";

export default function ProgressWithLabel() {
  return (
    <Progress className="max-w-md" value={45}>
      <div className="flex items-baseline justify-between gap-2">
        <ProgressLabel>Uploading files...</ProgressLabel>
        <ProgressValue />
      </div>
      <ProgressTrack>
        <ProgressIndicator />
      </ProgressTrack>
    </Progress>
  );
}
