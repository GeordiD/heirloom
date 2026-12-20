import { ActionIcon, useMantineColorScheme, type MantineColorScheme } from '@mantine/core';
import { useMounted } from '@mantine/hooks';
import { Moon, Sun, SunMoon } from 'lucide-react';
import { match } from 'ts-pattern';

export default function ThemeToggle() {
  const { colorScheme: storedColorScheme, setColorScheme } = useMantineColorScheme();
  // The server can't read the stored scheme, so match its `auto` until hydration is done.
  const mounted = useMounted();
  const colorScheme = mounted ? storedColorScheme : 'auto';

  function toggleMode() {
    setColorScheme(colorScheme === 'light' ? 'dark' : colorScheme === 'dark' ? 'auto' : 'light');
  }

  const label =
    colorScheme === 'auto'
      ? 'Theme mode: auto (system). Click to switch to light mode.'
      : `Theme mode: ${colorScheme}. Click to switch mode.`;

  return (
    <ActionIcon
      data-testid="theme-toggle"
      onClick={toggleMode}
      aria-label={label}
      title={label}
      variant="subtle"
      color="gray"
      size="lg"
    >
      <ToggleIcon mode={colorScheme} />
    </ActionIcon>
  );
}

function ToggleIcon({ mode, size = 18 }: { mode: MantineColorScheme; size?: number }) {
  return match(mode)
    .with('auto', () => <SunMoon size={size} />)
    .with('dark', () => <Sun size={size} />)
    .with('light', () => <Moon size={size} />)
    .exhaustive();
}
