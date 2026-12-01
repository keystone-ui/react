---
"@keystoneui/react": patch
---

Registry items list every package they import

`npx shadcn add` installs a component's listed packages and nothing else. Timeline left out `@base-ui/react`; Checkbox, Radio Group, Input OTP, Copy Button and Date Input left out `lucide-react`; Field and Input Group left out `class-variance-authority`. Each now lists them, so adding one of these to an app without those packages no longer leaves an unresolved import.
