"use client";

import { Button } from "@keystoneui/react/button";
import {
  EmojiPicker,
  EmojiPickerContent,
  EmojiPickerFooter,
  EmojiPickerSearch,
} from "@keystoneui/react/emoji-picker";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@keystoneui/react/popover";
import { useState } from "react";

export default function EmojiPickerInPopover() {
  const [emoji, setEmoji] = useState("💼");
  const [open, setOpen] = useState(false);

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger
        render={
          <Button
            aria-label={`Change icon, now ${emoji}`}
            size="icon"
            variant="outline"
          />
        }
      >
        <span aria-hidden className="text-lg">
          {emoji}
        </span>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-fit p-0">
        <EmojiPicker
          className="h-80"
          onEmojiSelect={(picked) => {
            setEmoji(picked.emoji);
            setOpen(false);
          }}
        >
          <EmojiPickerSearch />
          <EmojiPickerContent />
          <EmojiPickerFooter />
        </EmojiPicker>
      </PopoverContent>
    </Popover>
  );
}
