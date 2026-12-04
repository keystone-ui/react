import { Suspense } from "react";

import { DemoLoader } from "@/demos/loader";
import { clientOnlyDemoBox } from "@/lib/client-only-demos";
import { cn } from "@/lib/cn";

/**
 * Server component. Renders a demo through the client loader; demos that
 * read the clock at render (see lib/client-only-demos.ts) are wrapped in a
 * Suspense boundary so the prerendered shell carries a placeholder and the
 * component itself renders after hydration. The slot around them holds the
 * demo's box, so the frame keeps its height when the demo replaces the
 * placeholder; the demo sits at the top of the slot, where its own controls
 * stay put if it grows or shrinks.
 */
export function DemoRender({ name }: { name: string }) {
  const demo = <DemoLoader name={name} />;
  const box = clientOnlyDemoBox(name);
  if (!box) {
    return demo;
  }
  return (
    <div
      className={cn("flex min-h-(--demo-h) flex-col items-start", box)}
      data-demo-slot={name}
    >
      <Suspense fallback={<DemoPlaceholder name={name} />}>{demo}</Suspense>
    </div>
  );
}

function DemoPlaceholder({ name }: { name: string }) {
  return (
    <div
      aria-hidden="true"
      className="h-(--demo-h) w-(--demo-w) max-w-full animate-pulse rounded-lg bg-muted/60"
      data-demo-placeholder={name}
    />
  );
}
