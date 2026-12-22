import { Page } from '#/components/Page';
import RecipeCard from '#/components/RecipeCard';
import { emptyRecipeFilters, filterRecipes } from '#/components/recipe-filters/filterRecipes';
import { RecipeFilters } from '#/components/recipe-filters/RecipeFilters';
import { getApiClient } from '#/server/api-client';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { parseResponse } from 'hono/client';
import { useState } from 'react';

const recipesQueryOptions = {
  queryKey: ['recipes'] as const,
  queryFn: () => parseResponse(getApiClient().api.v1.recipes.$get()),
};

export const Route = createFileRoute('/_footer/recipes/')({
  loader: ({ context: { queryClient } }) => queryClient.ensureQueryData(recipesQueryOptions),
  component: RecipesPage,
});

function RecipesPage() {
  const { data: recipes = [] } = useQuery(recipesQueryOptions);
  const [filters, setFilters] = useState(emptyRecipeFilters);

  const filtered = filterRecipes(recipes, filters);

  return (
    <Page title="Recipes">
      <div className="mb-4">
        <RecipeFilters recipes={recipes} value={filters} onChange={setFilters} />
      </div>

      {recipes.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground">No recipes yet.</div>
      ) : filtered.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground">
          {filters.cuisine
            ? 'No recipes match these filters.'
            : `No recipes match “${filters.search}”.`}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filtered.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      )}
    </Page>
  );
}
