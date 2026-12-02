---
name: activity-feed
max_turns: 8
allowed_tools: [Read, Skill, Bash]
---

Using Keystone UI (`@keystoneui/react` installed), build the activity panel
for a customer record: a list of events (email sent, call logged, stage
changed, note added), newest first, each with who did it and how long ago it
happened, such as "2 hours ago". The events arrive as an array with ISO
timestamps.
