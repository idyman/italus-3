Feature/benefit tile: small line-icon, semibold title, muted body copy. Sits inside a 1px-gap grid so adjacent cards form hairline dividers.

```jsx
<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 1, background: 'var(--color-border)', border: '1px solid var(--color-border)' }}>
  <Card icon="assets/glyphs/glyph-34.svg" title="Visible Intent">
    Show what the system understood before action.
  </Card>
</div>
```

Always place `Card`s inside a CSS grid with `gap: 1px` and a `var(--color-border)` background — the 1px gap becomes the hairline divider between tiles.
