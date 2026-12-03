"use client";

import { Button } from "@keystoneui/react/button";
import { CodeBlock, CodeBlockContent } from "@keystoneui/react/code-block";
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@keystoneui/react/drawer";
import {
  Trace,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@keystoneui/react/trace";
import { ChevronRight, FilePen } from "lucide-react";

const diff = `   "devDependencies": {
-    "vitest": "^4.0.0"
+    "vitest": "^4.1.0"
   }`;

export default function TraceDrawer() {
  return (
    <Trace className="max-w-sm">
      <Drawer swipeDirection="right">
        <DrawerTrigger>
          <TraceLine>
            <TraceIcon>
              <FilePen />
            </TraceIcon>
            <TraceTitle>Edited package.json</TraceTitle>
            <TraceDescription>+1 -1</TraceDescription>
            <TraceIcon>
              <ChevronRight className="rtl:rotate-180" />
            </TraceIcon>
          </TraceLine>
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Edited package.json</DrawerTitle>
            <DrawerDescription>
              One line changed in devDependencies.
            </DrawerDescription>
          </DrawerHeader>
          <DrawerBody>
            <CodeBlock code={diff} diff size="sm">
              <CodeBlockContent />
            </CodeBlock>
          </DrawerBody>
          <DrawerFooter>
            <DrawerClose render={<Button variant="outline" />}>
              Close
            </DrawerClose>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </Trace>
  );
}
