import {
  Badge,
  Modal,
  createTheme,
  type CSSVariablesResolver,
  type MantineColorsTuple,
  defaultVariantColorsResolver,
  rem,
  virtualColor,
  type VariantColorsResolver,
} from '@mantine/core';

import classes from './modal.module.css';

// Mantine applies `primaryShade` to every color's filled variant, so a per-scheme shade like
// {light: 9, dark: 0} would also make dark-mode red a near-white. Instead lagoon is a virtual color
// with one tuple per scheme and the default shades (light 6, dark 8) land on today's --primary:
// #134f4d in light and #83c4ba in dark. Other shades are interpolated from white and black, and
// the shade after the primary (the filled hover) is a 10% darkening of it so black/white text stays legible.
const lagoonLight: MantineColorsTuple = [
  '#ecf1f1',
  '#d9e3e3',
  '#b8caca',
  '#95b0af',
  '#719594',
  '#427271',
  '#134f4d',
  '#114644',
  '#0e3c3b',
  '#0c3331',
];

const lagoonDark: MantineColorsTuple = [
  '#d4eae7',
  '#c1e2dc',
  '#b2dad4',
  '#a6d5cd',
  '#9cd0c8',
  '#93ccc3',
  '#8cc8bf',
  '#87c6bc',
  '#83c4ba',
  '#76b0a7',
];

// Mantine's gray is a cool blue-gray, so the neutral variants use anise tokens instead:
// light is the old shadcn `secondary` and subtle is the old `ghost`.
const variantColorResolver: VariantColorsResolver = (input) => {
  if (input.color === 'gray' && input.variant === 'light') {
    return {
      background: 'var(--secondary)',
      hover: 'color-mix(in srgb, var(--secondary) 80%, transparent)',
      color: 'var(--secondary-foreground)',
      border: `${rem(1)} solid transparent`,
    };
  }
  if (input.color === 'gray' && input.variant === 'subtle') {
    return {
      background: 'transparent',
      hover: 'light-dark(var(--accent), color-mix(in srgb, var(--accent) 50%, transparent))',
      hoverColor: 'var(--accent-foreground)',
      color: 'var(--foreground)',
      border: `${rem(1)} solid transparent`,
    };
  }
  return defaultVariantColorsResolver(input);
};

export const theme = createTheme({
  variantColorResolver,
  colors: {
    lagoonLight,
    lagoonDark,
    lagoon: virtualColor({ name: 'lagoon', light: 'lagoonLight', dark: 'lagoonDark' }),
  },
  primaryColor: 'lagoon',
  // The dark-mode primary is light, so filled variants need dark text to stay legible.
  autoContrast: true,
  defaultRadius: 'var(--radius)',
  fontFamily: 'var(--font-sans)',
  // Matches Tailwind's default body line height so existing screens don't shift.
  lineHeights: { md: '1.5' },
  components: {
    Badge: Badge.extend({ styles: { label: { textTransform: 'none' } } }),
    // Matches the old shadcn dialog: max-w-lg with 1rem gutters, clear of the top safe area, 1rem
    // from the viewport edge (content scrolls internally past `100dvh - 2 * yOffset`).
    Modal: Modal.extend({
      classNames: classes,
      defaultProps: {
        size: '32rem',
        xOffset: '1rem',
        yOffset: 'max(1rem, env(safe-area-inset-top), env(safe-area-inset-bottom))',
        closeButtonProps: { 'aria-label': 'Close' },
        padding: 'lg',
      },
    }),
  },
});

// The anise vars in styles.css already switch with `[data-mantine-color-scheme=dark]`, so both schemes share these values (error differs).
const colors = {
  '--mantine-color-body': 'var(--background)',
  '--mantine-color-text': 'var(--foreground)',
  '--mantine-color-dimmed': 'var(--muted-foreground)',
  '--mantine-color-default-border': 'var(--border)',
  '--mantine-color-placeholder': 'var(--muted-foreground)',
};

// Filled red follows the old shadcn destructive button (bg-destructive, hover /90, dark /60) with white text.
const red = (filled: string, hover: string) => ({
  '--mantine-color-red-filled': filled,
  '--mantine-color-red-filled-hover': hover,
});

export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {},
  light: {
    ...colors,
    '--mantine-color-error': 'var(--destructive)',
    ...red('var(--destructive)', 'color-mix(in srgb, var(--destructive) 90%, transparent)'),
  },
  // In dark mode --destructive is a dark fill; the foreground variant is the legible red.
  dark: {
    ...colors,
    '--mantine-color-error': 'var(--destructive-foreground)',
    ...red(
      'color-mix(in srgb, var(--destructive) 60%, transparent)',
      'color-mix(in srgb, var(--destructive) 70%, transparent)',
    ),
  },
});
