# Mantine migration

Replace shadcn/ui and Radix with [Mantine](https://mantine.dev) v9 in `apps/web`. Tickets are GitHub issues labeled `mantine`.

## Goal

Use a maintained, richer component library instead of owning copy-pasted component source. Tailwind stays, used for layout at call sites rather than for defining components.

## Decisions

### Scope

- Packages: `@mantine/core` and `@mantine/hooks` only. `@mantine/form`, `@mantine/notifications` and `@mantine/modals` are follow-ups. Modal form logic keeps its current `useState` handling.
- Replace every shadcn component in `src/components/ui` (button, input, label, card, badge, dropdown-menu, dialog) and the hand-rolled native controls (textarea, file inputs, checkboxes, icon buttons).
- Keep the custom sliding tab pill as is.
- Keep `lucide-react` for icons.

### Components

- Import Mantine components directly at call sites. `src/components/ui` survives only for genuinely shared components or molecules, never pass-through wrappers.
- Take Mantine's defaults on our palette, radius and font. Tune only what looks off; don't recreate the shadcn look.
- Customize the theme with Mantine-native mechanisms only: CSS variables, `theme.components` `defaultProps`, and CSS modules. No Tailwind classes in `theme.components` `classNames`: without a merge step, a call-site utility and a theme utility on the same property resolve by stylesheet order, not author intent.
- Tailwind classes go at call sites and always win over Mantine styles (see CSS layers).
- Add `postcss-preset-mantine` only when a CSS module needs its mixins.

### Theme and tokens

- The anise palette vars in `src/styles.css` (`--sea-ink`, `--lagoon`, `--surface`, ...) stay the single source of truth for both Tailwind and Mantine.
- `primaryColor` is `lagoon`, a `virtualColor` over `lagoonLight` and `lagoonDark` tuples whose default shades (light 6, dark 8) are today's `--primary` (`#134f4d`, `#83c4ba`). No `primaryShade` override, since it would apply to every color's filled variant.
- A `cssVariablesResolver` maps Mantine's body, text, dimmed and border variables to the anise vars, so Mantine surfaces match Tailwind's `bg-card`, `text-muted-foreground`, etc.
- A `variantColorResolver` maps `color="gray"` `light` and `subtle` variants to the anise `--secondary` and `--accent` tokens; other colors fall back to Mantine's resolver.
- Radius and font match today's `--radius` (`0.625rem`) and `--font-sans`.

### CSS layers

Import `@mantine/core/styles.layer.css` and declare `@layer theme, base, mantine, components, utilities;` so Tailwind utilities override Mantine.

### Color scheme

- Mantine's `ColorSchemeScript` and `localStorageColorSchemeManager({ key: 'theme' })` replace `THEME_INIT_SCRIPT` and `applyThemeMode`. Same storage key and `light`/`dark`/`auto` values, so stored preferences carry over.
- `ThemeToggle` uses `useMantineColorScheme`.
- Tailwind's `dark` variant targets `[data-mantine-color-scheme=dark]`; the anise dark vars move off `.dark` to the same selector.
- Keep the `theme-color` meta tags.

### `cn`

Remove `cn` (`clsx` + `tailwind-merge`). Use `clsx` directly and drop `tailwind-merge`. Sites that relied on merge behavior are restructured, not given a new merge helper. This lands as its own PR so it can be assessed separately.

## Process

- A Playwright acceptance suite (#1, a general e2e suite labeled `e2e`, not Mantine-specific) lands on `main` first, written against the current shadcn app.
- `mantine` is then cut from `main` as the integration branch. Each remaining ticket is one PR into `mantine` (`Closes #n`).
- A final `mantine` -> `main` PR lands everything at once, with a full-app QA checklist on desktop and the installed PWA, light and dark.
- Every ticket's acceptance criteria include: `vp check` and `vp build` pass, the Playwright suite passes, and the touched screens are checked by hand in light and dark.
- No new component tests: they would mostly test Mantine.

## Tickets

| Issue | Ticket                                                                                  | Blocked by |
| ----- | --------------------------------------------------------------------------------------- | ---------- |
| #1    | Playwright acceptance tests (general e2e suite, labeled `e2e`)                          | None       |
| #2    | Foundation: install, provider, theme, CSS layers                                        | #1         |
| #3    | Color scheme manager                                                                    | #2         |
| #4    | Components: Button/ActionIcon, form controls, Card, Badge, Menu                         | #2         |
| #5    | Modals: Dialog -> `Modal`                                                               | #4         |
| #6    | Remove `cn`                                                                             | #3, #4, #5 |
| #7    | Cleanup: `ui/` wrappers, radix-ui, cva, tw-animate-css, `components.json`, tokens, docs | #6         |
