import { getApiClient } from '#/server/api-client';
import { ArchivedBadge } from '#/components/recipe/ArchivedBadge';
import { FavoriteButton } from '#/components/recipe/FavoriteButton';
import { RecipeTopNav } from '#/components/recipe/RecipeTopNav';
import { clsx } from 'clsx';
import type { RecipeDetail, RecipeIngredient } from '@heirloom/api';
import { Badge } from '@mantine/core';
import { createFileRoute, notFound } from '@tanstack/react-router';
import { parseResponse } from 'hono/client';
import { useState } from 'react';

export const Route = createFileRoute('/recipes/$id')({
  loader: async ({ params }) => {
    const response = await getApiClient().api.v1.recipes[':id'].$get({ param: params });
    if (response.status === 404) throw notFound();
    return parseResponse(response);
  },
  component: RecipePage,
});

type Tab = 'ingredients' | 'instructions';

function RecipePage() {
  const recipe = Route.useLoaderData();
  const [activeTab, setActiveTab] = useState<Tab>('ingredients');

  return (
    <main className="mx-auto max-w-4xl px-4 py-4">
      <RecipeTopNav recipe={recipe} />

      <header className="mb-6 flex flex-col items-start gap-3">
        <div className="flex w-full items-start justify-between gap-3">
          <h1 data-testid="recipe-name" className="text-3xl font-bold text-foreground lg:text-4xl">
            {recipe.name}
          </h1>
          {/* A save still queued must keep its own recipe when the route's `$id` changes. */}
          <FavoriteButton key={recipe.id} recipe={recipe} />
        </div>
        <div className="flex flex-wrap gap-2 empty:hidden">
          {recipe.cuisine && (
            <Badge variant="light" color="gray">
              {recipe.cuisine}
            </Badge>
          )}
          {recipe.isArchived && <ArchivedBadge />}
        </div>
      </header>

      <div className="mb-6 flex rounded-full bg-muted p-1 lg:hidden">
        <TabButton tab="ingredients" activeTab={activeTab} onSelect={setActiveTab}>
          Ingredients
        </TabButton>
        <TabButton tab="instructions" activeTab={activeTab} onSelect={setActiveTab}>
          Instructions
        </TabButton>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <section className={clsx(activeTab !== 'ingredients' && 'hidden lg:block')}>
          <RecipeIngredients recipe={recipe} />
        </section>
        <section
          className={clsx(
            'flex-col gap-8',
            activeTab === 'instructions' ? 'flex' : 'hidden lg:flex',
          )}
        >
          <RecipeInstructions recipe={recipe} />
          <RecipeNotes recipe={recipe} />
        </section>
      </div>
    </main>
  );
}

type TabButtonProps = {
  tab: Tab;
  activeTab: Tab;
  onSelect: (tab: Tab) => void;
  children: React.ReactNode;
};

function TabButton({ tab, activeTab, onSelect, children }: TabButtonProps) {
  const isActive = tab === activeTab;
  return (
    <button
      type="button"
      aria-pressed={isActive}
      className={clsx(
        'flex-1 rounded-full py-2 text-sm font-medium transition-colors',
        isActive ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground',
      )}
      onClick={() => onSelect(tab)}
    >
      {children}
    </button>
  );
}

type RecipeSectionProps = { recipe: RecipeDetail };

function RecipeIngredients({ recipe }: RecipeSectionProps) {
  return (
    <div>
      <h2 className="mb-4 hidden text-2xl font-bold text-foreground lg:block">Ingredients</h2>
      <div className="space-y-6">
        {recipe.ingredients.map((group, index) => (
          <div key={index}>
            {group.name && (
              <h3 className="mb-1 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                {group.name}
              </h3>
            )}
            <ul className="divide-y">
              {group.items.map((ingredient, itemIndex) => (
                <IngredientItem key={itemIndex} ingredient={ingredient} />
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

function IngredientItem({ ingredient }: { ingredient: RecipeIngredient }) {
  return (
    <li
      data-testid="recipe-ingredient"
      data-unused={ingredient.isUnused}
      className={clsx(
        'py-2.5',
        ingredient.isUnused
          ? 'text-muted-foreground line-through'
          : ingredient.isSubstituted
            ? 'text-primary'
            : 'text-foreground',
      )}
    >
      {ingredient.name}
    </li>
  );
}

function RecipeInstructions({ recipe }: RecipeSectionProps) {
  return (
    <div>
      <h2 className="mb-4 hidden text-2xl font-bold text-foreground lg:block">Instructions</h2>
      <ol className="space-y-5">
        {recipe.instructions.map((instruction, index) => (
          <li key={index} className="flex items-start gap-3">
            <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
              {index + 1}
            </span>
            <span className="leading-relaxed text-foreground">{instruction}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function RecipeNotes({ recipe }: RecipeSectionProps) {
  if (!recipe.notes.length) return null;

  return (
    <div>
      <h2 className="mb-3 text-xl font-bold text-foreground">Notes</h2>
      <ul className="space-y-2 rounded-lg bg-muted p-4">
        {recipe.notes.map((note, index) => (
          <li key={index} className="text-foreground">
            {note}
          </li>
        ))}
      </ul>
    </div>
  );
}
