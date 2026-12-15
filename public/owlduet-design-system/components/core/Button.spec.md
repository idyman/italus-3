# Button — Component Family Specification

OwlDuet Labs Design System · v1.1 · Owner: Design Systems
Consumes: `tokens/button.css` (component layer) → `tokens/colors|typography|spacing|motion.css` (primitives)

Every button in the system shares one skeleton: **52px height — one height everywhere, no size variants — 2px radius, Inter 600, 14px, uppercase, tracking 0.04em, ease-out-expo transitions at 250ms**. This includes segmented controls and the FAB: everything clickable that reads as a button sits on the same 52px line. Variants change fill, border, and content slots — never the skeleton. Max content width before truncation: 320px, single line, ellipsis.

---

## 1. Core Visual Hierarchy

### 1.1 Primary — `hierarchy=primary`

Solid fill. `--color-text-primary` (#F2F1EE) fill with `--color-text-on-accent` (#0A0A0B) label; hover shifts fill to gold `--color-accent` with `--shadow-btn-hover` glow and `--lift-btn` rise.

- **Use when:** the single most important action in the view — "Request Technical Briefing", form submit, confirm dialog default.
- **Don't use:** more than **one per view/surface** (modal counts as its own surface). Never for navigation-only actions.
- **Anatomy:** height `--btn-height` · padding `0 var(--btn-pad-x)` (26px) · radius `--btn-radius`.

### 1.2 Secondary — `hierarchy=secondary`

Ghost: transparent fill, 1px `--color-border-ghost-btn` border, `--color-text-primary` label. Hover: gold border + `rgba(255,255,255,0.04)` wash.

- **Use when:** supporting actions beside a primary ("Cancel", "View Assets"), or repeated actions in card grids.
- **Don't use:** as the sole CTA of a marketing surface (too quiet); stacked more than 3 in a row — switch to tertiary.

### 1.3 Tertiary / Text — `hierarchy=tertiary`

Transparent, borderless. Label `--color-text-body`; hover: label `--color-accent` + `--color-accent-wash` fill. Same height/padding as secondary so rows align — the reduced weight comes from color, not size.

- **Use when:** low-emphasis or repeated actions — "Learn more", table row actions, dialog dismiss, toolbar overflow.
- **Don't use:** for destructive confirmation, or floating alone with no surrounding context (looks like a label). Minimum touch area is preserved by the full-height hit box even though the visual is text-only.

---

## 2. Structural & Layout Variations

Property: `iconPosition = none | leading | trailing | only`

| Variant | Slot order | Gap | Rules |
|---|---|---|---|
| Text only | `[pad][label][pad]` | — | Default. Label never wraps. |
| Icon + Text (leading) | `[pad][icon][gap][label][pad]` | `--btn-gap` 10px | Icon = context/category (e.g. download glyph). Icon `--btn-icon-size` 18px, `currentColor`. |
| Text + Icon (trailing) | `[pad][label][gap][icon][pad]` | same | Icon = direction/consequence only: arrows, chevron, external-link. Never decorative. |
| Icon-only | `[icon]` centered | — | Square: width = height (52px), symmetric padding. **Requires `aria-label`** + tooltip on 500ms hover. For toolbars and narrow viewports. Don't icon-only a primary CTA. |
| Split button | `[main action][1px divider][caret]` | — | See below. |

**Split Button / Dropdown — `SplitButton`**
Two segments in one group: main segment triggers the default action; caret segment (`--btn-split-caret-width` 44px, chevron 16px) opens a menu of alternatives ("Export ▸ Export as WAV / Stems / MIDI").

- **Use when:** one dominant action has 2–5 sibling variants. **Don't use** when actions are unrelated (use a plain menu) or when there's no sensible default.
- Segments share hierarchy styling (primary or secondary only — never tertiary/FAB); divider: `rgba(0,0,0,0.2)` on solid fills, `--color-border` on ghost.
- Behavior: caret gets `aria-haspopup="menu"` + `aria-expanded`; menu opens below-start, 4px offset; `Esc` closes; each segment is its own focus stop.

---

## 3. Specialty Functional Types

### 3.1 Destructive / Danger — `tone=danger`

`tone` composes with hierarchy (like gold does for default): **primary+danger** = solid `--color-danger` fill, dark label (5.15:1); **secondary+danger** = ghost with `--color-danger-border` border, `--color-danger-text` label (6.6:1 on bg); **tertiary+danger** = red text only.

- **Use when:** irreversible or data-losing actions — Delete, Revoke, Disconnect. Pair a danger-primary confirm with a secondary (never danger) cancel in dialogs.
- **Don't use:** for merely negative-sounding actions (Sign out, Unsubscribe from list) — those are default tone. Never place danger-primary as the auto-focused default in a confirm dialog.

### 3.2 Toggle / Segmented — `SegmentedControl`

2–5 equal-height (52px, same as all buttons) segments in one bordered group (`--color-border`, radius `--btn-radius` on group only, 1px internal dividers). Selected: `--color-accent-wash` fill + `--color-accent` label; unselected: `--color-text-dim`.

- **Use when:** switching views/modes with one always active (Mono/Stereo, Grid/List). Single-select = `role="radiogroup"`; multi-select toggles = `aria-pressed` per button.
- **Don't use:** as navigation tabs (use Tabs), for actions that fire commands, or with >5 segments (use Select). Selection is instant; never combine with a submit.

### 3.3 Floating Action Button — `FAB`

`--fab-size` 52×52 (same height as every button), radius `--btn-radius` (square corners are brand-load-bearing — **no circles**), `--color-accent` fill, dark 22px glyph, `--fab-shadow`. Fixed bottom-right, 24px inset (16px mobile); rises `--lift-md` on hover.

- **Use when:** one screen-level persistent creation/trigger action on mobile/compact web ("New session").
- **Don't use:** more than one; on desktop layouts with a visible primary; for destructive actions. FAB replaces the primary — never show both for the same action. Requires `aria-label`; content must add bottom padding ≥ 88px so the FAB never occludes final rows.

---

## 4. Interactive States (all variants)

| State | Visual | Rules |
|---|---|---|
| Default | Per variant | — |
| Hover | Fill/border shift + `translateY(var(--lift-btn))`; solid fills gain their glow shadow | Pointer devices only |
| Focus | `box-shadow: 0 0 0 3px <tone>-shadow` ring (gold default / red danger), no outline removal without replacement | `:focus-visible` only — never on mouse click |
| Active / Pressed | Fill → `<tone>-hover`, transform returns to 0, shadow removed | Feels "pressed down" |
| Loading | 16px `--btn-spinner-size` spinner in the **leading icon slot** (replaces leading icon if present; otherwise label shifts right by icon+gap); label stays visible at 0.7 opacity; width is **locked** to pre-loading width | `aria-busy="true"`, `pointer-events:none`, not `disabled` (stays in a11y tree). Spinner keeps animating under `prefers-reduced-motion` (it conveys status) but other transitions stop |
| Disabled | 0.5 opacity, transforms/shadows stripped, `cursor:not-allowed` | Prefer hiding or explaining over disabling; disabled elements are exempt from contrast minimums but never carry tooltips-only explanations |

State precedence: `disabled > loading > active > focus > hover > default`.

**Keyboard:** `Tab` focus · `Enter`/`Space` activate · split caret: `ArrowDown` opens menu · segmented: arrow keys move selection (radiogroup pattern).

---

## 5. Naming Conventions — Figma ↔ Code

Figma component: `Button` with properties (booleans/variants map 1:1 to props):

| Figma property | Values | Code prop | Default |
|---|---|---|---|
| `Hierarchy` | Primary / Secondary / Tertiary | `variant` (existing `Button.jsx` API) | `primary` |
| `Tone` | Default / Danger | `tone` | `default` |
| `Icon position` | None / Leading / Trailing / Only | `iconPosition` | `none` |
| `State` | Default / Hover / Focus / Active / Loading / Disabled | (interactive; `loading` + `disabled` are props) | `default` |
| `Label` (text prop) | — | `children` | — |
| `Icon` (instance-swap) | any 18px glyph | `icon` | — |

Separate Figma components (not Button variants): `SplitButton`, `SegmentedControl`, `FAB` — they have different anatomy and a11y contracts.

CSS classes (BEM, as in `brand-overview.html`): `.btn`, `.btn--primary|--secondary|--tertiary`, `.btn--danger` (tone modifier, composes), `.btn--icon-only`, `.btn--loading`, `.btn-split`, `.seg-group`/`.seg-btn`, `.fab`.

```jsx
<Button variant="primary">Request Briefing</Button>
<Button variant="secondary" icon={<DownloadGlyph/>} iconPosition="leading">Assets</Button>
<Button variant="primary" tone="danger" loading>Delete Session</Button>
<SplitButton label="Export" onPrimary={exportWav} items={exportItems}/>
<SegmentedControl options={["Mono","Stereo"]} value={mode} onChange={setMode}/>
<FAB aria-label="New session" icon={<PlusGlyph/>}/>
```

## Do / Don't

| ✅ Do | ❌ Don't |
|---|---|
| One primary per surface; demote the rest | Two solid CTAs side by side |
| Lock width during loading | Let the button reflow when the spinner appears |
| Trailing icons only for direction/consequence | Decorative trailing icons |
| `aria-label` on every icon-only and FAB | Rely on the tooltip as the accessible name |
| Danger tone only for irreversible actions | Red "Sign out" |

## Migration Note (v1.1)

The 38px `compact` size is retired: one height (52px) everywhere. `Button.jsx` still accepts `size="compact"` — treat it as deprecated and remove the prop at the next breaking release; existing call sites render at 52px.

## Open Questions

- Dense data tables may eventually pressure the one-height rule — revisit if row-inline actions appear.
- Should segmented control support icon-only segments (needs per-segment labels)?
