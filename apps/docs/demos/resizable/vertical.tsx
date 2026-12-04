"use client";

import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@keystoneui/react/resizable";

export default function ResizableVertical() {
  // A vertical group fills its container's height and its panels share it.
  // In a container sized by its content, it collapses once the panels mount.
  return (
    <div className="h-[200px] w-full max-w-md">
      <ResizablePanelGroup className="rounded-lg border" orientation="vertical">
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
    </div>
  );
}
