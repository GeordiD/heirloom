import {
  Badge,
  createTheme,
  type CSSVariablesResolver,
  type MantineColorsTuple,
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

export const theme = createTheme({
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
  light: { ...colors, '--mantine-color-error': 'var(--destructive)' },
  // In dark mode --destructive is a dark fill; the foreground variant is the legible red.
  dark: { ...colors, '--mantine-color-error': 'var(--destructive-foreground)' },
});
