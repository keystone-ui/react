"use client";

import {
  EmojiPicker,
  EmojiPickerContent,
  EmojiPickerFooter,
  EmojiPickerSearch,
} from "@keystoneui/react/emoji-picker";

export default function EmojiPickerDefault() {
  return (
    <EmojiPicker
      className="h-80 rounded-lg border"
      onEmojiSelect={({ emoji }) => console.log(emoji)}
    >
      <EmojiPickerSearch />
      <EmojiPickerContent />
      <EmojiPickerFooter />
    </EmojiPicker>
  );
}
