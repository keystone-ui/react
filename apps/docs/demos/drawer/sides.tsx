"use client";

import { Button } from "@keystoneui/react/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@keystoneui/react/drawer";

const DRAWER_SIDES = [
  { swipeDirection: "up", label: "Top" },
  { swipeDirection: "right", label: "Right" },
  { swipeDirection: "down", label: "Bottom" },
  { swipeDirection: "left", label: "Left" },
] as const;

export default function DrawerSides() {
  return (
    <div className="flex flex-wrap gap-2">
      {DRAWER_SIDES.map((side) => (
        <Drawer key={side.swipeDirection} swipeDirection={side.swipeDirection}>
          <DrawerTrigger render={<Button variant="outline" />}>
            {side.label}
          </DrawerTrigger>
          <DrawerContent className="data-[swipe-direction=down]:max-h-[50dvh] data-[swipe-direction=up]:max-h-[50dvh]">
            <DrawerHeader>
              <DrawerTitle>Drawer from {side.label.toLowerCase()}</DrawerTitle>
              <DrawerDescription>
                This drawer slides in from the {side.label.toLowerCase()} of the
                screen.
              </DrawerDescription>
            </DrawerHeader>
            <DrawerFooter>
              <DrawerClose render={<Button variant="outline" />}>
                Cancel
              </DrawerClose>
              <Button>Submit</Button>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      ))}
    </div>
  );
}
