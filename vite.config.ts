import { serwist } from '@serwist/vite';
import { devtools } from '@tanstack/devtools-vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import { defineConfig } from 'vite-plus';

import tailwindcss from '@tailwindcss/vite';
import viteReact from '@vitejs/plugin-react';
import { nitro } from 'nitro/vite';

// Let TanStack Start serve dev requests: Nitro can intercept assets without Sec-Fetch-Dest on LAN HTTP.
const nitroPlugins = nitro({ rollupConfig: { external: [/^@sentry\//] } }).map((plugin) => {
  const { apply } = plugin;
  return {
    ...plugin,
    apply(config, env) {
      if (env.command === 'serve' && !env.isPreview) return false;
      return typeof apply === 'function' ? apply(config, env) : !apply || apply === env.command;
    },
  } satisfies typeof plugin;
});

const config = defineConfig({
  staged: {
    '*': 'vp check --fix',
  },
  lint: { options: { typeAware: true, typeCheck: true } },
  fmt: {
    singleQuote: true,
    semi: true,
  },
  resolve: { tsconfigPaths: true },
  server: { port: 3000 },
  plugins: [
    devtools(),
    ...nitroPlugins,
    tailwindcss(),
    tanstackStart(),
    viteReact({
      babel: {
        plugins: [['babel-plugin-react-compiler']],
      },
    }),
    serwist({
      swSrc: 'src/sw.ts',
      swDest: 'sw.js',
      globDirectory: '.output/public',
      injectionPoint: 'self.__SW_MANIFEST',
      rollupFormat: 'iife',
    }),
  ],
});

export default config;
