"use client";

import {
  Trace,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@keystoneui/react/trace";
import {
  CircleAlert,
  CircleCheck,
  CircleDashed,
  LoaderCircle,
} from "lucide-react";

export default function TraceDefault() {
  return (
    <Trace className="max-w-sm">
      <TraceLine>
        <TraceIcon className="text-(--success-text,var(--success))">
          <CircleCheck />
        </TraceIcon>
        <TraceTitle>Read package.json</TraceTitle>
        <TraceDescription>0.4s</TraceDescription>
      </TraceLine>
      <TraceLine status="error">
        <TraceIcon>
          <CircleAlert />
        </TraceIcon>
        <TraceTitle>Failed to run pnpm install --frozen-lockfile</TraceTitle>
      </TraceLine>
      <TraceLine status="running">
        <TraceIcon>
          <LoaderCircle className="animate-spin" />
        </TraceIcon>
        <TraceTitle>Updating pnpm-lock.yaml</TraceTitle>
      </TraceLine>
      <TraceLine status="pending">
        <TraceIcon>
          <CircleDashed />
        </TraceIcon>
        <TraceTitle>Run pnpm test</TraceTitle>
      </TraceLine>
    </Trace>
  );
}
