"use client";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@keystoneui/react/select";

const languages: Record<string, string> = {
  javascript: "JavaScript",
  typescript: "TypeScript",
  python: "Python",
  java: "Java",
  csharp: "C#",
  rust: "Rust",
  go: "Go",
  swift: "Swift",
};

// The count sits outside the label's ellipsis, so a long first label never
// hides that more are selected.
function renderValue(value: string[]) {
  if (value.length === 0) {
    return "Select languages…";
  }
  return (
    <>
      <span className="min-w-0 truncate">{languages[value[0]]}</span>
      {value.length > 1 ? (
        <span className="shrink-0">(+{value.length - 1} more)</span>
      ) : null}
    </>
  );
}

export default function SelectMultiple() {
  return (
    <Select defaultValue={["javascript", "typescript"]} multiple>
      <SelectTrigger className="w-56">
        <SelectValue className="flex gap-1">{renderValue}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {Object.entries(languages).map(([key, label]) => (
            <SelectItem key={key} value={key}>
              {label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
