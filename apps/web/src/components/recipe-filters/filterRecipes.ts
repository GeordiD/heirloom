import type { RecipeSummary } from '@heirloom/api';

export interface RecipeFilterState {
  search: string;
  cuisine: string | null;
}

export const emptyRecipeFilters: RecipeFilterState = { search: '', cuisine: null };

export function filterRecipes(recipes: RecipeSummary[], { search, cuisine }: RecipeFilterState) {
  const query = search.toLowerCase();

  return recipes.filter(
    (recipe) =>
      (!cuisine || recipe.cuisine === cuisine) &&
      (recipe.name.toLowerCase().includes(query) || recipe.cuisine?.toLowerCase().includes(query)),
  );
}
