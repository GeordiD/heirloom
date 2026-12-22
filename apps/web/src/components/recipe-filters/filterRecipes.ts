import type { RecipeSummary } from '@heirloom/api';

export interface RecipeFilterState {
  search: string;
  cuisine: string | null;
  includeArchived: boolean;
}

export const emptyRecipeFilters: RecipeFilterState = {
  search: '',
  cuisine: null,
  includeArchived: false,
};

export function filterRecipes(
  recipes: RecipeSummary[],
  { search, cuisine, includeArchived }: RecipeFilterState,
) {
  const query = search.toLowerCase();

  return recipes.filter(
    (recipe) =>
      (includeArchived || !recipe.isArchived) &&
      (!cuisine || recipe.cuisine === cuisine) &&
      (recipe.name.toLowerCase().includes(query) || recipe.cuisine?.toLowerCase().includes(query)),
  );
}
