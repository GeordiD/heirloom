import {
  Badge,
  createTheme,
  type CSSVariablesResolver,
  type MantineColorsTuple,
  defaultVariantColorsResolver,
  rem,
  type VariantColorsResolver,
} from '@mantine/core';

// Interpolated from the dark-mode primary (#83c4ba) at index 0 to the light-mode primary
// (#134f4d) at index 9.
const lagoon: MantineColorsTuple = [
  '#83c4ba',
  '#77b7ae',
  '#6aaaa2',
  '#5e9d96',
  '#51908a',
  '#45837d',
  '#387671',
  '#2c6965',
  '#1f5c59',
  '#134f4d',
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
      hover: 'var(--heirloom-ghost-hover)',
      color: 'var(--foreground)',
      border: `${rem(1)} solid transparent`,
    };
  }
  return defaultVariantColorsResolver(input);
};

export const theme = createTheme({
  variantColorResolver,
  colors: { lagoon },
  primaryColor: 'lagoon',
  primaryShade: { light: 9, dark: 0 },
  // The dark-mode primary is light, so filled variants need dark text to stay legible.
  autoContrast: true,
  defaultRadius: 'var(--radius)',
  fontFamily: 'var(--font-sans)',
  // Matches Tailwind's default body line height so existing screens don't shift.
  lineHeights: { md: '1.5' },
  components: {
    Badge: Badge.extend({ styles: { label: { textTransform: 'none' } } }),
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

export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {},
  light: {
    ...colors,
    '--mantine-color-error': 'var(--destructive)',
    '--heirloom-ghost-hover': 'var(--accent)',
  },
  // In dark mode --destructive is a dark fill; the foreground variant is the legible red.
  dark: {
    ...colors,
    '--mantine-color-error': 'var(--destructive-foreground)',
    '--heirloom-ghost-hover': 'color-mix(in srgb, var(--accent) 50%, transparent)',
  },
});
