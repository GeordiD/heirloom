# End-to-end testing

Playwright tests in `apps/web/e2e/` cover the app's essential flows. They are a regression baseline, not tied to a feature.

## Running

Docker must be running. Nothing else is needed: no docker-compose, no dev servers, no `ANTHROPIC_API_KEY`.

```sh
vp run test:e2e
```

Pass Playwright flags directly, without a `--` (for example `vp run test:e2e --headed` or `vp run test:e2e -g "renames a recipe"`). Failed tests keep a trace in `apps/web/test-results/`; `apps/web/playwright-report/` holds the HTML report. Both are gitignored. Vitest skips everything under `e2e/`.

The suite uses Chromium on the Pixel 7 device profile, light mode, `serviceWorkers: 'block'` and one worker. Because Playwright's block stub resolves `register()` to `undefined`, each page load logs `Service worker registration failed TypeError: … (reading 'waiting')`. This is expected and harmless.

## How it works

`apps/web/playwright.config.ts` wires everything together.

1. Global setup (`e2e/global-setup.ts`) starts a `postgres:16-alpine` container with Testcontainers, sets `DATABASE_URL` in `process.env`, runs the migrations and starts a tiny server on port 3102 for the recipe page the URL import scrapes. Its teardown stops both.
2. The project's `webServer` entries start after global setup and inherit `DATABASE_URL`: the API on port 3101 and the web app on port 3100 (`API_ORIGIN` points it at the API). The web server also gets `DEVTOOLS_CONSOLE_PIPING=off`, which `apps/web/vite.config.ts` reads to turn off the TanStack devtools console piping; with it on, the browser and server log output echo back and forth and flood the test output. The ports differ from the dev stack so both can run at once.
3. Every test starts from the same data. `e2e/test.ts` exports a `test` whose auto fixture calls `resetDatabase`, which truncates every table (`RESTART IDENTITY CASCADE`) and re-inserts the fixtures. Import `test` and `expect` from `./test`, not from `@playwright/test`.

## Fixtures

`@heirloom/api/testing` (`apps/api/src/testing/`) exports `runMigrations(url)`, `resetDatabase(url)` and `fixtures`. `scripts/run-migrations.mjs` uses the same `runMigrations`. Tests read names and text from `fixtures` instead of repeating literals.

- 1 user.
- 3 recipes with ingredients, instructions and notes: Spaghetti Carbonara, Chicken Tikka Masala, Black Bean Tacos.
- 1 archived recipe, Beef Stroganoff (`fixtures.archivedRecipe`, not part of `fixtures.recipes`).
- Black Bean Tacos is a favorite (`fixtures.favoriteRecipeName`); the other recipes are not.
- A meal plan for the current week with Spaghetti Carbonara on Monday dinner and the custom text "Sushi night" on Tuesday lunch.
- A shopping list with 3 items: Paper towels, Coffee beans (checked) and Dish soap.

When a schema change breaks the fixtures, fix `apps/api/src/testing/database.ts`.

## Fake LLM

The API runs with `LLM_MODE=fake`, which swaps the four prompt functions in `apps/api/src/services/prompts/` for canned versions that sit next to the real ones (`*.fake.ts`). `ANTHROPIC_API_KEY` is optional in this mode. The outputs are fixed:

| Function                  | Canned result                                                                       |
| ------------------------- | ----------------------------------------------------------------------------------- |
| `extractRecipe`           | The recipe "Imported Pancakes"                                                      |
| `extractRecipeFromPhotos` | The recipe "Photographed Waffles"                                                   |
| `parseIngredient`         | A leading number becomes the quantity and the rest the name; unit and note are null |
| `matchIngredient`         | Never matches; the parsed name becomes a new ingredient                             |

The URL import test scrapes `e2e/assets/recipe.html`, served locally, so fetching and cleaning the page run for real. The photo and file tests upload `recipe-photo.png` and `recipe.txt` from the same folder; photo compression runs for real.

When you add a prompt function, add a fake next to it and select it with `env.LLM_MODE`.

## Conventions

- Put a `data-testid` on anything a test clicks, types into or reads. Use role selectors only for generic containers such as `dialog` and `menu`.
- Name test IDs in kebab-case for what the element is, not its element type: `recipe-rename`, `meal-slot-remove`.
- Give repeated rows an ID on the row (`shopping-item`) and filter by text within it: `page.getByTestId('shopping-item').filter({ hasText: 'Dish soap' })`. Rows that only contain inputs have no text to filter on, so filter on the input's value: `filter({ has: page.locator('input[value="2 eggs"]') })`.
- One spec file per flow area. Share code with plain helper functions; there are no page objects.
- Navigate with `goto(page, path)` from `./test`. It waits for `data-hydrated` on `<html>`, which the root route sets once React has hydrated. A click or `fill` before that is lost.
- Wait with web-first assertions (`await expect(...)`). Don't use sleeps or retries.
