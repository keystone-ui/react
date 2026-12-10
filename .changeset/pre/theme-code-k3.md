---
"@keystoneui/mcp": patch
---

`keystoneui theme` accepts k3 codes

The theme builder now emits k3 codes for a theme that k1 and k2 can't express: a Soft or Sharp style, or non-default chart colors. A k3 code keeps k2's heading font and density and adds the style and chart colors, so any density combines with any style. k3 also adds Cozy, a density between Default and Compact with 36px default controls. The CLI reads every field, and the builder link it prints reopens them. k1 and k2 codes read exactly as before.
