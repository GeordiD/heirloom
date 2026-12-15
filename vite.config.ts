import { configDefaults, defineConfig } from 'vite-plus';

export default defineConfig({
  staged: {
    '*': 'vp check --fix',
  },
  test: { exclude: [...configDefaults.exclude, '**/e2e/**'] },
  lint: { options: { typeAware: true, typeCheck: true } },
  fmt: {
    singleQuote: true,
    semi: true,
  },
});
