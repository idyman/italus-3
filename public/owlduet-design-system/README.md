# Handoff: OwlDuet Labs Design System

## Overview
This is the complete OwlDuet Labs brand + UI design system — visual identity (logo system, colors, type, iconography, motion) and a starter component library (Button, Card, Input), documented and demoed in `brand-overview.html`.

## About the Design Files
The files in this bundle are **design references built in HTML/CSS** — they show the intended look, spacing, states, and motion, not production code to import as-is. The task is to **recreate this system in the target codebase's actual environment** (React, Vue, SwiftUI, native, etc.) using its established patterns — or, if no environment exists yet, to set one up using the tokens and components documented here as source of truth.

## Fidelity
**High-fidelity.** Colors, typography, spacing, radii, and component states are final and pixel-specific. Recreate pixel-perfectly using the codebase's existing libraries and patterns; do not "reinterpret" the values.

## Brand
- **Name**: OwlDuet Labs
- **Product**: reproducible, on-device AI for professional audio
- **Voice**: restrained, technical, precise — a near-black lab aesthetic with one warm gold accent
- **Logo**: a wordmark ("OwlDuet" / "OwlDuet Labs") + an "owl-eye rings" mark — two mirrored clusters of 5 concentric ring bands. Full logo system (horizontal/vertical lockups, eyes-only mark, circle/square enclosures, app icon, social avatars) in `assets/logo-system/` and `assets/app-icon/`, in 3 colorways: gold-on-black, white-on-black, black-on-white. Never redraw the mark — use the provided SVGs/PNGs verbatim.
- **Iconography**: every glyph icon is built from one module — a quarter-circle ring wedge (band thickness 8.845 units, radius step 15.037 units), rotated into 1–4 corners of a frame. See `assets/logo-system/icon-grid-module.svg` and the "Grid system" spec in `brand-overview.html`.

## Design Tokens
All CSS custom properties, defined in `tokens/*.css` and imported via `styles.css`:
- **Colors** (`tokens/colors.css`): `--color-bg`/`--color-surface` #0A0A0B, `--color-surface-raised` #111113, `--color-accent` #B69656 (gold), `--color-accent-hover` #d1b06f, text scale from `--color-text-primary` #F2F1EE down to `--color-text-faint` #7D7E84, hairline borders as rgba white 0.08–0.2.
- **Typography** (`tokens/typography.css`): `--font-sans` = Inter (display/body), `--font-mono` = IBM Plex Mono (labels/buttons/eyebrows), `--font-headline` = DM Serif Display (optional warmer headline variant, additive — not a replacement for Inter). Full type scale and tracking values in the file.
- **Spacing** (`tokens/spacing.css`): 4px base unit, scale up to 96px section rhythm; content column caps at 1440px.
- **Motion** (`tokens/motion.css`): durations 0.25–0.4s, `ease-out-expo` easing, defined lift/scale amounts for hover states.
- **Radius**: `--radius-sm` = 2px is the *only* radius used anywhere in the system — no larger radii, no fully-rounded corners except true circles (rings, avatars).

## Components
Source in `components/core/` (React, plain inline-style, no external UI kit dependency):
- **Button** (`Button.jsx`): `variant` = primary | secondary, `size` = default | compact. States: default, hover, focus-visible (3px gold ring), active, disabled. Full CSS reference (class-based, framework-agnostic) is inlined in `brand-overview.html`'s Components section — copy directly if not using React.
- **Card** (`Card.jsx`): `size` = default | large. Icon (28–30px) + title + body. Hover: raised background + icon scale 1.12 + lift.
- **Input** (`Input.jsx`): `as` = input | textarea, optional `label`. Focus state: gold border + 3px glow ring.

All three have a "Hand-off — CSS" code block with the exact, copy-pasteable vanilla CSS class equivalents, plus a React usage snippet, in `brand-overview.html`.

## Assets
- `assets/logo-system/` — wordmark, eyes mark, all lockups (horizontal/vertical/"OwlDuet Labs" full lockup), circle/square enclosures, grid-module construction pieces. All extracted from the source Figma file with exact path/geometry data (not approximated).
- `assets/app-icon/` — rounded-square app icon and circular social avatar, pre-rendered to all standard platform sizes (`assets/app-icon/png/`): 1024/512/192/180/152/144/120/96/32/16 for app icons; 800/512/400/320/192/128 for social avatars.
- `assets/glyphs/` — feature icon set (existing line icons + the new ring-module icon family: signal, sync, focus, detect, precision, playback, connect, calibrate).

## Files
- `brand-overview.html` — the full visual spec: logo (+ construction grid), colors, typography, spacing, iconography, components (with all states + hand-off code), motion. Open directly in a browser.
- `guidelines/` — individual @dsCard specimen pages (logo system, app/social icons, core components) for the design-system browser view.
- `styles.css` + `tokens/*.css` — the actual token stylesheet; import this as-is if the target stack can consume plain CSS custom properties.
- `components/core/*.jsx` — reference React implementations.

## Interactions & Behavior
- Buttons/cards/inputs use CSS transitions only (no JS-driven animation) — `background`, `transform`, `box-shadow`, `border-color`, all on `ease-out-expo`, 250–400ms.
- No responsive breakpoints are defined beyond fluid `clamp()` type sizing and a `--content-max` container cap — treat this as a component/token library, not a page layout, when integrating.
