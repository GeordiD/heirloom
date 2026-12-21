import { Page } from '#/components/Page';
import stylesCss from '#/styles.css?raw';
import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Checkbox,
  getPrimaryShade,
  isVirtualColor,
  Menu,
  Textarea,
  TextInput,
  useComputedColorScheme,
  useMantineCssVariablesResolver,
  useMantineTheme,
} from '@mantine/core';
import { useMounted } from '@mantine/hooks';
import { createFileRoute } from '@tanstack/react-router';
import { MoreVertical, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';

export const Route = createFileRoute('/design-system')({
  component: DesignSystemPage,
});

// Every custom property declared in the `:root` block of styles.css, so the list can't drift.
// The dark-scheme block redeclares the same names, so `:root` alone gives the full list.
const ROOT_TOKENS = Array.from(
  (/:root\s*{([^}]*)}/.exec(stylesCss)?.[1] ?? '').matchAll(/^\s*(--[\w-]+)\s*:/gm),
  (match) => match[1],
);

// Computed values of the given custom properties, re-read whenever Mantine switches the scheme
// attribute on <html>, since the vars are redefined there.
function useCssVarValues(names: string[]) {
  const [values, setValues] = useState<Record<string, string>>({});
  const key = names.join();
  useEffect(() => {
    const root = document.documentElement;
    const read = () => {
      const style = getComputedStyle(root);
      setValues(
        Object.fromEntries(
          key.split(',').map((name) => [name, style.getPropertyValue(name).trim()]),
        ),
      );
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(root, { attributes: true, attributeFilter: ['data-mantine-color-scheme'] });
    return () => observer.disconnect();
  }, [key]);
  return values;
}

function Swatch({ name, value, testId }: { name: string; value: string; testId: string }) {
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
        <div data-testid="swatch-value" className="font-mono text-xs text-muted-foreground">
          {value}
        </div>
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

function LagoonTuples() {
  const theme = useMantineTheme();
  const primary = theme.colors[theme.primaryColor];
  if (!isVirtualColor(primary)) return null;
  return (
    <>
      <h3 className="mb-3 text-base font-medium text-foreground">
        {theme.primaryColor} (virtual color: {primary.light} in light, {primary.dark} in dark)
      </h3>
      {(
        [
          ['light', primary.light],
          ['dark', primary.dark],
        ] as const
      ).map(([scheme, name]) => {
        const shade = getPrimaryShade(theme, scheme);
        return (
          <div key={name} className="mb-6">
            <h4 className="mb-2 font-mono text-sm text-foreground">
              {name} (primary in {scheme}: shade {shade})
            </h4>
            <div className="grid grid-cols-5 gap-3 sm:grid-cols-10">
              {theme.colors[name].map((_, index) => (
                <div key={index} data-testid="lagoon-shade" className="text-center text-xs">
                  <div
                    className="h-12 rounded-md border border-border"
                    style={{ background: `var(--mantine-color-${name}-${index})` }}
                  />
                  <div className="mt-1 font-mono text-foreground">{index}</div>
                  {index === shade && <div className="font-semibold text-primary">primary</div>}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </>
  );
}

const RESOLVED_VARIANTS = [
  { color: 'gray', variant: 'light' },
  { color: 'gray', variant: 'subtle' },
  { color: 'red', variant: 'filled' },
];

// What the theme's variantColorResolver returns for the neutral and red button variants.
function ResolvedVariants() {
  const theme = useMantineTheme();
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-border text-muted-foreground">
            {['props', 'background', 'hover', 'color', 'hoverColor'].map((heading) => (
              <th key={heading} className="py-2 pr-3 font-medium">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {RESOLVED_VARIANTS.map(({ color, variant }) => {
            const resolved = theme.variantColorResolver({ color, variant, theme });
            return (
              <tr
                key={`${color}-${variant}`}
                data-testid="resolved-variant"
                className="border-b border-border align-top"
              >
                <td className="py-2 pr-3 font-mono whitespace-nowrap text-foreground">
                  variant="{variant}" color="{color}"
                </td>
                {[resolved.background, resolved.hover, resolved.color, resolved.hoverColor].map(
                  (value, index) => (
                    <td key={index} className="py-2 pr-3 font-mono break-all text-muted-foreground">
                      {value}
                    </td>
                  ),
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

const ICON = <Pencil size={16} />;

function DesignSystemPage() {
  const scheme = useComputedColorScheme('light');
  // The server can't read the stored scheme, so only show it once hydration is done.
  const mounted = useMounted();
  const theme = useMantineTheme();
  const resolveCssVariables = useMantineCssVariablesResolver();
  const mantineVars = Object.keys(resolveCssVariables?.(theme).light ?? {});
  const values = useCssVarValues([...ROOT_TOKENS, ...mantineVars]);
  return (
    <Page title="Design system">
      <p className="mb-8 text-muted-foreground">
        This page follows the current color scheme
        {mounted && (
          <>
            {' '}
            (now <strong>{scheme}</strong>)
          </>
        )}
        . Use the theme toggle in the nav bar to flip between light, dark and auto.
      </p>

      <Section id="palette" title="Anise palette">
        <div className="grid gap-4 sm:grid-cols-2">
          {ROOT_TOKENS.map((name) => (
            <Swatch key={name} name={name} value={values[name] ?? ''} testId="palette-swatch" />
          ))}
        </div>
      </Section>

      <Section id="mantine" title="Mantine">
        <LagoonTuples />
        <h3 className="mb-3 text-base font-medium text-foreground">
          CSS variables set by cssVariablesResolver
        </h3>
        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          {mantineVars.map((name) => (
            <Swatch key={name} name={name} value={values[name] ?? ''} testId="mantine-swatch" />
          ))}
        </div>
        <h3 className="mb-3 text-base font-medium text-foreground">
          variantColorResolver output (theme.ts)
        </h3>
        <ResolvedVariants />
      </Section>

      <Section id="components" title="Components (as used in the app)">
        <Group title="Button">
          <Example props="(defaults)">
            <Button>Filled</Button>
          </Example>
          <Example props='size="lg"'>
            <Button size="lg">Large</Button>
          </Example>
          <Example props="disabled">
            <Button disabled>Disabled</Button>
          </Example>
          <Example props='variant="default"'>
            <Button variant="default">Default</Button>
          </Example>
          <Example props='variant="default" size="sm"'>
            <Button variant="default" size="sm">
              Small
            </Button>
          </Example>
          <Example props='variant="default" size="lg"'>
            <Button variant="default" size="lg">
              Large
            </Button>
          </Example>
          <Example props='variant="default" disabled'>
            <Button variant="default" disabled>
              Disabled
            </Button>
          </Example>
          <Example props='variant="subtle" color="gray"'>
            <Button variant="subtle" color="gray">
              Subtle gray
            </Button>
          </Example>
          <Example props='variant="subtle" color="gray" disabled'>
            <Button variant="subtle" color="gray" disabled>
              Disabled
            </Button>
          </Example>
          <Example props='color="red" size="sm"'>
            <Button color="red" size="sm">
              Delete
            </Button>
          </Example>
        </Group>

        <Group title="ActionIcon">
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
          <Example props='variant="subtle" color="gray" size="lg" disabled'>
            <ActionIcon variant="subtle" color="gray" size="lg" disabled aria-label="Disabled">
              {ICON}
            </ActionIcon>
          </Example>
          <Example props='variant="subtle" color="red"'>
            <ActionIcon variant="subtle" color="red" aria-label="Subtle red">
              <Trash2 size={16} />
            </ActionIcon>
          </Example>
          <Example props='variant="light" color="gray" size="lg"'>
            <ActionIcon variant="light" color="gray" size="lg" aria-label="Light gray">
              {ICON}
            </ActionIcon>
          </Example>
          <Example props='variant="default" size="lg"'>
            <ActionIcon variant="default" size="lg" aria-label="Default">
              <Plus size={16} />
            </ActionIcon>
          </Example>
          <Example props='variant="default" size="lg" disabled'>
            <ActionIcon variant="default" size="lg" disabled aria-label="Default disabled">
              <Plus size={16} />
            </ActionIcon>
          </Example>
          <Example props='variant="filled" color="dark" radius="xl"'>
            <ActionIcon variant="filled" color="dark" radius="xl" aria-label="Dark">
              <Trash2 size={12} />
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
          <Example props='label size="xs"'>
            <TextInput label="Meal name" size="xs" defaultValue="Value" />
          </Example>
          <Example props='type="search" leftSection placeholder'>
            <TextInput type="search" placeholder="Search..." leftSection={<Search size={16} />} />
          </Example>
        </Group>

        <Group title="Textarea">
          <Example props='rows={2} placeholder="Describe this step..."'>
            <Textarea rows={2} placeholder="Describe this step..." />
          </Example>
          <Example props="rows={2} disabled">
            <Textarea rows={2} disabled defaultValue="Disabled" />
          </Example>
        </Group>

        <Group title="Checkbox">
          <Example props="(unchecked)">
            <Checkbox aria-label="Unchecked" />
          </Example>
          <Example props="checked">
            <Checkbox aria-label="Checked" defaultChecked />
          </Example>
        </Group>

        <Group title="Badge">
          <Example props='variant="light" color="gray"'>
            <Badge variant="light" color="gray">
              Italian
            </Badge>
          </Example>
        </Group>

        <Group title="Card">
          <Example props="withBorder">
            <Card withBorder className="w-64">
              Card with border
            </Card>
          </Example>
        </Group>

        <Group title="Menu">
          <Example props='Menu position="bottom-end" offset={8} + Menu.Item color="red"'>
            <Menu position="bottom-end" offset={8}>
              <Menu.Target>
                <ActionIcon
                  data-testid="menu-example-target"
                  variant="light"
                  color="gray"
                  size="lg"
                  aria-label="More options"
                >
                  <MoreVertical size={16} />
                </ActionIcon>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item>Rename</Menu.Item>
                <Menu.Divider />
                <Menu.Item color="red">Delete</Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </Example>
        </Group>
      </Section>
    </Page>
  );
}
