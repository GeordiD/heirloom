# Color System

This project uses **Tailwind semantic color utilities** that automatically handle light/dark mode transitions. Use these instead of raw CSS variable references or manual `dark:` variants.

## Text Colors

- `text-foreground` — Primary text (headings, main content)
- `text-muted-foreground` — Secondary text (labels, descriptions, empty states)
- `text-primary` — Brand accent text (links, "View Recipe →", action labels)

## Background Colors

- `bg-background` — Page background (set on `body`, rarely needed directly)
- `bg-card` — Surface background (nav bar, cards, overlays)
- `bg-accent` — Hover/chip background (icon hover states, toggle buttons, badges)
- `bg-muted` — Subtle fill (secondary sections, muted regions)

## Border Colors

- `border-border` — All borders (nav dividers, card outlines, button borders)

## Brand Tints

- `bg-lagoon/N` — Lagoon tint at opacity N (e.g. `selection:bg-lagoon/24`)

## Semantic State Colors

- `text-destructive` / `bg-destructive` — Error/delete states

## ❌ Avoid Raw CSS Variable References

Don't use raw CSS variable references in Tailwind classes:

```tsx
// ❌ Don't do this
<h1 className="text-[var(--sea-ink)]">Title</h1>
<p className="text-[var(--sea-ink-soft)]">Description</p>
<nav className="bg-[var(--surface)] border-[var(--chip-line)]">...</nav>

// ✅ Do this instead
<h1 className="text-foreground">Title</h1>
<p className="text-muted-foreground">Description</p>
<nav className="bg-card border-border">...</nav>
```

## How It Works

The anise palette vars (defined in `apps/web/src/styles.css`) are the raw color primitives:

| Primitive var    | Light                    | Dark                     |
| ---------------- | ------------------------ | ------------------------ |
| `--sea-ink`      | `#3e3c39`                | `#fffdf8`                |
| `--sea-ink-soft` | `#86837d`                | `#b7b3ac`                |
| `--lagoon-deep`  | `#134f4d`                | `#388785`                |
| `--lagoon`       | `#388785`                | `#83c4ba`                |
| `--sand`         | `#e8e3db`                | `#302d29`                |
| `--surface`      | `rgba(255,255,255,0.74)` | `rgba(42,40,37,0.8)`     |
| `--chip-bg`      | `rgba(255,255,255,0.8)`  | `rgba(62,60,57,0.9)`     |
| `--chip-line`    | `rgba(19,79,77,0.18)`    | `rgba(131,196,186,0.24)` |
| `--bg-base`      | `#fffdf8`                | `#22211e`                |

The shadcn semantic vars reference the primitives, and Tailwind's `@theme inline` exposes them as utilities:

| Tailwind utility        | Shadcn var           | Primitive                                  |
| ----------------------- | -------------------- | ------------------------------------------ |
| `text-foreground`       | `--foreground`       | `--sea-ink`                                |
| `text-muted-foreground` | `--muted-foreground` | `--sea-ink-soft`                           |
| `text-primary`          | `--primary`          | `--lagoon-deep` (light), `--lagoon` (dark) |
| `bg-card`               | `--card`             | `--surface`                                |
| `bg-accent`             | `--accent`           | `--chip-bg`                                |
| `bg-muted`              | `--muted`            | `--sand`                                   |
| `border-border`         | `--border`           | `--chip-line`                              |
| `bg-background`         | `--background`       | `--bg-base`                                |
| `bg-lagoon`             | —                    | `--lagoon`                                 |

Dark mode is automatic — Mantine sets `data-mantine-color-scheme` on `<html>`, which updates the primitive vars, and all semantic utilities follow.

## Mantine variants

Neutral buttons map to anise tokens through `variantColorResolver` in `apps/web/src/theme.ts`:

- Secondary: `variant="light" color="gray"` (`--secondary` background, `--secondary-foreground` text).
- Ghost: `variant="subtle" color="gray"` (transparent, `--accent` hover).

Plain `light` and `subtle` (no `color`) are lagoon-tinted, and Mantine's other gray variants are its cool blue-gray. Use `color="gray"` on `light`/`subtle` buttons, icon buttons and badges that should look neutral.

## Dark Mode Implementation

- **Toggle**: `ThemeToggle` component in the nav bar — cycles light → dark → auto
- **Default**: System preference (`auto`)
- **Persistence**: Stored in `localStorage` under key `theme` by Mantine's `localStorageColorSchemeManager`
- **Flash prevention**: Mantine's `ColorSchemeScript` in the `<head>` of `__root.tsx` sets the attribute before first paint
