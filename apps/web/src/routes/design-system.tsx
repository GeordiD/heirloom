import { Page } from '#/components/Page';
import ThemeToggle from '#/components/ThemeToggle';
import stylesCss from '#/styles.css?raw';
import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Checkbox,
  Menu,
  Paper,
  Textarea,
  TextInput,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core';
import { createFileRoute } from '@tanstack/react-router';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';

export const Route = createFileRoute('/design-system')({
  component: DesignSystemPage,
});

// Every custom property declared in the `:root` block of styles.css, so the list can't drift.
const ROOT_TOKENS = Array.from(
  (/:root\s*{([^}]*)}/.exec(stylesCss)?.[1] ?? '').matchAll(/^\s*(--[\w-]+)\s*:/gm),
  (match) => match[1],
);

const MANTINE_VARS = [
  '--mantine-color-body',
  '--mantine-color-text',
  '--mantine-color-dimmed',
  '--mantine-color-default-border',
  '--mantine-color-placeholder',
  '--mantine-color-error',
  '--mantine-color-gray-light',
  '--mantine-color-gray-light-hover',
  '--mantine-color-gray-light-color',
];

const LAGOON_SHADES = Array.from({ length: 10 }, (_, index) => index);

// Re-reads when the scheme changes, since the vars are redefined on <html>.
function useComputedVar(name: string) {
  const scheme = useComputedColorScheme('light');
  const [value, setValue] = useState('');
  useEffect(() => {
    setValue(getComputedStyle(document.documentElement).getPropertyValue(name).trim());
  }, [name, scheme]);
  return value;
}

function Swatch({ name, testId }: { name: string; testId: string }) {
  const value = useComputedVar(name);
  // Non-color tokens such as --radius get no swatch.
  const isColor = value !== '' && CSS.supports('color', value);
  return (
    <div data-testid={testId} className="flex items-center gap-3">
      <div
        className="size-12 shrink-0 rounded-md border border-border"
        style={isColor ? { background: `var(${name})` } : undefined}
      />
      <div className="min-w-0 text-sm">
        <div className="font-mono text-foreground">{name}</div>
        <div className="font-mono text-xs text-muted-foreground">{value}</div>
      </div>
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section data-testid={`section-${id}`} className="mb-10">
      <h2 className="mb-4 border-b border-border pb-2 text-xl font-semibold text-foreground">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Example({ props, children }: { props: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-1">
      {children}
      <code className="text-xs text-muted-foreground">{props}</code>
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mb-6">
      <h3 className="mb-3 text-base font-medium text-foreground">{title}</h3>
      <div className="flex flex-wrap items-start gap-x-6 gap-y-4">{children}</div>
    </div>
  );
}

function LagoonShades() {
  const theme = useMantineTheme();
  const scheme = useComputedColorScheme('light');
  const shade =
    typeof theme.primaryShade === 'number' ? theme.primaryShade : theme.primaryShade[scheme];
  return (
    <div className="mb-6 grid grid-cols-5 gap-3 sm:grid-cols-10">
      {LAGOON_SHADES.map((index) => (
        <div key={index} data-testid="lagoon-shade" className="text-center text-xs">
          <div
            className="h-12 rounded-md border border-border"
            style={{ background: `var(--mantine-color-lagoon-${index})` }}
          />
          <div className="mt-1 font-mono text-foreground">{index}</div>
          {index === shade && <div className="font-semibold text-primary">primary</div>}
        </div>
      ))}
    </div>
  );
}

const ICON = <Pencil size={16} />;

function DesignSystemPage() {
  const scheme = useComputedColorScheme('light');
  return (
    <Page title="Design system" actions={<ThemeToggle />}>
      <p className="mb-8 text-muted-foreground">
        This page follows the current color scheme (now <strong>{scheme}</strong>). Use the toggle
        to flip between light, dark and auto.
      </p>

      <Section id="palette" title="Anise palette">
        <div className="grid gap-4 sm:grid-cols-2">
          {ROOT_TOKENS.map((name) => (
            <Swatch key={name} name={name} testId="palette-swatch" />
          ))}
        </div>
      </Section>

      <Section id="mantine" title="Mantine">
        <h3 className="mb-3 text-base font-medium text-foreground">
          lagoon (primaryShade light: 9, dark: 0)
        </h3>
        <LagoonShades />
        <h3 className="mb-3 text-base font-medium text-foreground">Mapped CSS variables</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          {MANTINE_VARS.map((name) => (
            <Swatch key={name} name={name} testId="mantine-swatch" />
          ))}
        </div>
      </Section>

      <Section id="components" title="Components">
        <Group title="Button">
          <Example props='variant="filled"'>
            <Button variant="filled">Filled</Button>
          </Example>
          <Example props='variant="default"'>
            <Button variant="default">Default</Button>
          </Example>
          <Example props='variant="subtle" color="gray"'>
            <Button variant="subtle" color="gray">
              Subtle gray
            </Button>
          </Example>
          <Example props='variant="light" color="gray"'>
            <Button variant="light" color="gray">
              Light gray
            </Button>
          </Example>
          <Example props='variant="light"'>
            <Button variant="light">Light</Button>
          </Example>
          <Example props='color="red"'>
            <Button color="red">Red</Button>
          </Example>
          <Example props='variant="light" color="red"'>
            <Button variant="light" color="red">
              Light red
            </Button>
          </Example>
          <Example props="disabled">
            <Button disabled>Disabled</Button>
          </Example>
          <Example props='variant="default" disabled'>
            <Button variant="default" disabled>
              Disabled
            </Button>
          </Example>
          <Example props="loading">
            <Button loading>Loading</Button>
          </Example>
          <Example props='size="sm"'>
            <Button size="sm">Small</Button>
          </Example>
          <Example props='size="sm" variant="default"'>
            <Button size="sm" variant="default">
              Small default
            </Button>
          </Example>
          <Example props='size="lg"'>
            <Button size="lg">Large</Button>
          </Example>
        </Group>

        <Group title="ActionIcon">
          <Example props='variant="filled"'>
            <ActionIcon variant="filled" aria-label="Filled">
              {ICON}
            </ActionIcon>
          </Example>
          <Example props='variant="filled" color="dark" radius="xl" size="sm"'>
            <ActionIcon variant="filled" color="dark" radius="xl" size="sm" aria-label="Dark">
              <Trash2 size={12} />
            </ActionIcon>
          </Example>
          <Example props='variant="default"'>
            <ActionIcon variant="default" aria-label="Default">
              {ICON}
            </ActionIcon>
          </Example>
          <Example props='variant="subtle" color="gray" size="lg"'>
            <ActionIcon variant="subtle" color="gray" size="lg" aria-label="Subtle gray">
              {ICON}
            </ActionIcon>
          </Example>
          <Example props='variant="subtle" color="gray" size="sm"'>
            <ActionIcon variant="subtle" color="gray" size="sm" aria-label="Subtle gray small">
              {ICON}
            </ActionIcon>
          </Example>
          <Example props='variant="light" size="lg"'>
            <ActionIcon variant="light" size="lg" aria-label="Light">
              {ICON}
            </ActionIcon>
          </Example>
          <Example props='variant="light" color="gray"'>
            <ActionIcon variant="light" color="gray" aria-label="Light gray">
              {ICON}
            </ActionIcon>
          </Example>
          <Example props='variant="subtle" color="red"'>
            <ActionIcon variant="subtle" color="red" aria-label="Subtle red">
              <Trash2 size={16} />
            </ActionIcon>
          </Example>
          <Example props='variant="light" color="red"'>
            <ActionIcon variant="light" color="red" aria-label="Light red">
              <Trash2 size={16} />
            </ActionIcon>
          </Example>
          <Example props="disabled">
            <ActionIcon disabled aria-label="Disabled">
              {ICON}
            </ActionIcon>
          </Example>
          <Example props="loading">
            <ActionIcon loading aria-label="Loading">
              {ICON}
            </ActionIcon>
          </Example>
        </Group>

        <Group title="TextInput">
          <Example props='label="Label" placeholder="Placeholder"'>
            <TextInput label="Label" placeholder="Placeholder" />
          </Example>
          <Example props='label description="Helper text"'>
            <TextInput label="Label" description="Helper text" defaultValue="Value" />
          </Example>
          <Example props='label error="Something is wrong"'>
            <TextInput label="Label" error="Something is wrong" defaultValue="Value" />
          </Example>
          <Example props="label disabled">
            <TextInput label="Label" disabled defaultValue="Disabled" />
          </Example>
        </Group>

        <Group title="Textarea">
          <Example props='label="Notes" placeholder="Placeholder" autosize'>
            <Textarea label="Notes" placeholder="Placeholder" autosize minRows={2} />
          </Example>
          <Example props='label error="Something is wrong"'>
            <Textarea label="Notes" error="Something is wrong" defaultValue="Value" />
          </Example>
          <Example props="label disabled">
            <Textarea label="Notes" disabled defaultValue="Disabled" />
          </Example>
        </Group>

        <Group title="Checkbox">
          <Example props="unchecked">
            <Checkbox label="Unchecked" />
          </Example>
          <Example props="defaultChecked">
            <Checkbox label="Checked" defaultChecked />
          </Example>
          <Example props="indeterminate">
            <Checkbox label="Indeterminate" indeterminate />
          </Example>
          <Example props="disabled">
            <Checkbox label="Disabled" disabled />
          </Example>
          <Example props="disabled defaultChecked">
            <Checkbox label="Disabled checked" disabled defaultChecked />
          </Example>
        </Group>

        <Group title="Badge">
          <Example props='variant="light"'>
            <Badge variant="light">Italian</Badge>
          </Example>
          <Example props='variant="filled"'>
            <Badge variant="filled">Filled</Badge>
          </Example>
          <Example props='variant="default"'>
            <Badge variant="default">Default</Badge>
          </Example>
          <Example props='variant="light" color="gray"'>
            <Badge variant="light" color="gray">
              Gray
            </Badge>
          </Example>
          <Example props='variant="light" color="red"'>
            <Badge variant="light" color="red">
              Red
            </Badge>
          </Example>
        </Group>

        <Group title="Card / Paper">
          <Example props="withBorder (as in RecipeCard)">
            <Card withBorder className="w-64">
              Card with border
            </Card>
          </Example>
          <Example props="Card">
            <Card className="w-64">Card</Card>
          </Example>
          <Example props='Paper withBorder p="md"'>
            <Paper withBorder p="md" className="w-64">
              Paper with border
            </Paper>
          </Example>
          <Example props='Paper shadow="sm" p="md"'>
            <Paper shadow="sm" p="md" className="w-64">
              Paper with shadow
            </Paper>
          </Example>
        </Group>

        <Group title="Menu">
          <Example props='Menu position="bottom-start" + Menu.Item color="red"'>
            <Menu position="bottom-start" offset={8}>
              <Menu.Target>
                <Button data-testid="menu-example-target" variant="default">
                  Open menu
                </Button>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item leftSection={<Pencil size={14} />}>Rename</Menu.Item>
                <Menu.Item leftSection={<Plus size={14} />}>Add</Menu.Item>
                <Menu.Divider />
                <Menu.Item color="red" leftSection={<Trash2 size={14} />}>
                  Delete
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </Example>
        </Group>
      </Section>
    </Page>
  );
}
