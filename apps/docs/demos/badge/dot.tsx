"use client";

import { Badge, BadgeDot } from "@keystoneui/react/badge";

export default function BadgeDotDemo() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge variant="secondary">
        <BadgeDot />
        Draft
      </Badge>
      <Badge variant="info">
        <BadgeDot />
        Awaiting signature
      </Badge>
      <Badge variant="success">
        <BadgeDot />
        Active
      </Badge>
      <Badge variant="warning">
        <BadgeDot />
        Expiring
      </Badge>
      <Badge variant="error">
        <BadgeDot />
        Overdue
      </Badge>
    </div>
  );
}
