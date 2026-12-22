"use client";

import { AspectRatio } from "@keystoneui/react/aspect-ratio";

export default function AspectRatioSquare() {
  return (
    <div className="w-full max-w-xs overflow-hidden rounded-lg border">
      <AspectRatio ratio={1}>
        <div className="flex h-full w-full items-center justify-center bg-muted text-muted-foreground">
          1 : 1
        </div>
      </AspectRatio>
    </div>
  );
}
