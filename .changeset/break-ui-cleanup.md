---
"@keystoneui/react": patch
---

`FieldSeparator` grows with text that wraps

Before, the separator was a fixed 20px tall, so text that wrapped ran over the field or button below it. Text wraps at 200% text on a phone, with a long translation of "Or continue with", or in a narrow column. Now the separator grows with its text and breaks a word wider than the column. The line stays on the middle of the text, and each wrapped line is centered. One line of text, or none, still gives a 20px separator. If you added `h-auto` to work around this, you can leave it in.
