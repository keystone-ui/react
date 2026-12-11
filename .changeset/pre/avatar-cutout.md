---
"@keystoneui/react": patch
---

Avatar: the gaps around overlapped avatars and around a badge are cut out, not drawn as a ring

`AvatarGroup` and `AvatarBadge` used to separate avatars with a 2px ring in the page background color, which showed as an outline in the wrong color on any other surface: a Card, a popover, a muted row. The gap is now cut out of the avatar with a CSS mask, so it shows whatever is behind it, in light and dark mode and right to left.

The cut reads local variables, so it follows the avatar's size: `--ks-avatar-gap` (2px), `--ks-avatar-overlap` (set on `AvatarGroup`, which now applies it as the overlap margin) and `--ks-avatar-badge` (the badge's size). The mask is on `AvatarImage` and `AvatarFallback`; content placed straight in `Avatar` isn't cut.

If you restyled the ring (for example `*:data-[slot=avatar]:ring-card` on the group), that class no longer has a ring to change. To get the ring back, add `[mask-image:none]` to `AvatarImage` and `AvatarFallback` and the ring classes to `Avatar`.
