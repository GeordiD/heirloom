import { MantineProvider } from '@mantine/core';
import NavBar from '#/components/NavBar';
import { TanStackDevtools } from '@tanstack/react-devtools';
import type { QueryClient } from '@tanstack/react-query';
import { HeadContent, Scripts, createRootRouteWithContext } from '@tanstack/react-router';
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools';
import { useEffect } from 'react';
import { getSerwist } from 'virtual:serwist';
import TanStackQueryDevtools from '../integrations/tanstack-query/devtools';
import appCss from '../styles.css?url';
import { cssVariablesResolver, theme } from '../theme';

interface MyRouterContext {
  queryClient: QueryClient;
}

const THEME_INIT_SCRIPT = `(function(){try{var stored=window.localStorage.getItem('theme');var mode=(stored==='light'||stored==='dark'||stored==='auto')?stored:'auto';var prefersDark=window.matchMedia('(prefers-color-scheme: dark)').matches;var resolved=mode==='auto'?(prefersDark?'dark':'light'):mode;var root=document.documentElement;root.classList.remove('light','dark');root.classList.add(resolved);if(mode==='auto'){root.removeAttribute('data-theme')}else{root.setAttribute('data-theme',mode)}root.style.colorScheme=resolved;}catch(e){}})();`;

export const Route = createRootRouteWithContext<MyRouterContext>()({
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1, viewport-fit=cover',
      },
      {
        title: 'Heirloom',
      },
      { name: 'theme-color', content: '#fffdf8', media: '(prefers-color-scheme: light)' },
      { name: 'theme-color', content: '#22211e', media: '(prefers-color-scheme: dark)' },
    ],
    links: [
      {
        rel: 'stylesheet',
        href: appCss,
      },
      {
        rel: 'manifest',
        href: '/manifest.json',
      },
    ],
  }),
  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    getSerwist()
      .then((sw) => sw?.register())
      .catch((error: unknown) => console.error('Service worker registration failed', error));
  }, []);

  // Lets e2e tests wait until React has hydrated before they interact.
  useEffect(() => {
    document.documentElement.dataset.hydrated = 'true';
  }, []);

  return (
    <html
      lang="en"
      className="prevent-document-horizontal-scroll [--top-bar-offset:calc(3.5rem+env(safe-area-inset-top))]"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <HeadContent />
      </head>
      <body className="prevent-document-horizontal-scroll prevent-touch-focus-zoom font-sans antialiased [overflow-wrap:anywhere] selection:bg-lagoon/24">
        <MantineProvider theme={theme} cssVariablesResolver={cssVariablesResolver}>
          <NavBar />
          {children}
        </MantineProvider>
        <TanStackDevtools
          config={{
            triggerHidden: true,
          }}
          plugins={[
            {
              name: 'Tanstack Router',
              render: <TanStackRouterDevtoolsPanel />,
            },
            TanStackQueryDevtools,
          ]}
        />
        <Scripts />
      </body>
    </html>
  );
}
