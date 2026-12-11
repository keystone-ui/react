"use client";

import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
} from "@keystoneui/react/avatar";

const SIZES = ["sm", "default", "lg"] as const;

/** Pure red, so any pixel that isn't red in a gap is a ring or a missed cut. */
const SURFACE = "rgb(255, 0, 0)";

function Group({
  size,
  testId,
}: {
  size: (typeof SIZES)[number];
  testId: string;
}) {
  return (
    <AvatarGroup data-testid={testId}>
      {["AB", "CD", "EF"].map((initials) => (
        <Avatar key={initials} size={size}>
          <AvatarFallback>{initials}</AvatarFallback>
        </Avatar>
      ))}
      <AvatarGroupCount>+3</AvatarGroupCount>
    </AvatarGroup>
  );
}

export function AvatarCutoutFixture() {
  return (
    <div
      className="flex flex-col items-start gap-6 p-8"
      data-testid="surface"
      style={{ backgroundColor: SURFACE }}
    >
      {SIZES.map((size) => (
        <Group key={size} size={size} testId={`group-${size}`} />
      ))}
      <div dir="rtl">
        <Group size="lg" testId="group-rtl" />
      </div>
      <div className="flex gap-4">
        {SIZES.map((size) => (
          <Avatar data-testid={`badged-${size}`} key={size} size={size}>
            <AvatarFallback>GH</AvatarFallback>
            <AvatarBadge data-testid={`badge-${size}`} />
          </Avatar>
        ))}
      </div>
      <Avatar data-testid="lone">
        <AvatarFallback>IJ</AvatarFallback>
      </Avatar>
    </div>
  );
}
