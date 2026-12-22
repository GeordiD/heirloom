import { Page } from '#/components/Page';
import RecipeCard from '#/components/RecipeCard';
import { getApiClient } from '#/server/api-client';
import { useQuery } from '@tanstack/react-query';
import { TextInput } from '@mantine/core';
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
      <TextInput
        type="search"
        placeholder="Search recipes..."
        aria-label="Search recipes"
        leftSection={<Search size={16} />}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="mb-4"
      />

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
