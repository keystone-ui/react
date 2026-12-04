"use client";

import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@keystoneui/react/resizable";

export default function ResizableVertical() {
  // A vertical group needs a height of its own: its panels share it, and a
  // group sized by its content has nothing to share once the panels mount.
  return (
    <ResizablePanelGroup
      className="h-[200px] max-w-md rounded-lg border"
      orientation="vertical"
    >
      <ResizablePanel defaultSize="40%">
        <div className="flex h-full items-center justify-center p-4">
          <span className="font-semibold text-sm">Top</span>
        </div>
      </ResizablePanel>
      <ResizableHandle />
      <ResizablePanel defaultSize="60%">
        <div className="flex h-full items-center justify-center p-4">
          <span className="font-semibold text-sm">Bottom</span>
        </div>
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
