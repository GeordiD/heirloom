import { Button } from '#/components/ui/button';
import { useMantineColorScheme, type MantineColorScheme } from '@mantine/core';
import { Moon, Sun, SunMoon } from 'lucide-react';
import { match } from 'ts-pattern';

export default function ThemeToggle() {
  const { colorScheme, setColorScheme } = useMantineColorScheme();

  function toggleMode() {
    setColorScheme(colorScheme === 'light' ? 'dark' : colorScheme === 'dark' ? 'auto' : 'light');
  }

  const label =
    colorScheme === 'auto'
      ? 'Theme mode: auto (system). Click to switch to light mode.'
      : `Theme mode: ${colorScheme}. Click to switch mode.`;

  return (
    <Button
      data-testid="theme-toggle"
      onClick={toggleMode}
      aria-label={label}
      title={label}
      variant="ghost"
    >
      <ToggleIcon mode={colorScheme} />
    </Button>
  );
}

function ToggleIcon({ mode, size = 18 }: { mode: MantineColorScheme; size?: number }) {
  return match(mode)
    .with('auto', () => <SunMoon size={size} />)
    .with('dark', () => <Sun size={size} />)
    .with('light', () => <Moon size={size} />)
    .exhaustive();
}
