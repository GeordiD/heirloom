import { Page } from '#/components/Page';
import RecipeCard from '#/components/RecipeCard';
import { Input } from '#/components/ui/input';
import { getApiClient } from '#/server/api-client';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { parseResponse } from 'hono/client';
import { Search } from 'lucide-react';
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
  const [search, setSearch] = useState('');

  const filtered = recipes.filter(
    (r) =>
      !search ||
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.cuisine?.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <Page title="Recipes">
      <div className="relative mb-4">
        <Search
          size={16}
          className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          placeholder="Search recipes..."
          aria-label="Search recipes"
          data-testid="recipes-search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {recipes.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground">No recipes yet.</div>
      ) : filtered.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground">
          No recipes match &ldquo;{search}&rdquo;.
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
