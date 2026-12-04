---
"@keystoneui/mcp": minor
---

`keystoneui theme` reads k2 theme codes and installs density on its own

The theme builder now sets a heading font and a density. A theme that changes either one gets a k2 code, `k2_<base>_<L>_<C>_<H>_<radius>_<font>_<heading>_<density>`. Every other theme keeps its k1 code, so a code you already shared still means the same theme. `keystoneui theme <code>` accepts both: it prints a k2 code's heading font and density and links back to the builder with them set.

`--only density` installs only the control-height ladder, the same `--ks-control-*` values as the `density/compact` item:

```bash
npx @keystoneui/mcp theme k2_zinc_0.21_0.006_285.885_default_geist_source-serif_compact --only density
```

`get_theme_info` describes both code formats and the new `?only=density` part.
