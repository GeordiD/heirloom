import type { RecipeSummary } from '@heirloom/api';

export interface RecipeFilterState {
  search: string;
  cuisine: string | null;
  includeArchived: boolean;
  favoritesOnly: boolean;
}

export const emptyRecipeFilters: RecipeFilterState = {
  search: '',
  cuisine: null,
  includeArchived: false,
  favoritesOnly: false,
};

export function filterRecipes(
  recipes: RecipeSummary[],
  { search, cuisine, includeArchived, favoritesOnly }: RecipeFilterState,
) {
  const query = search.toLowerCase();

  return recipes.filter(
    (recipe) =>
      (includeArchived || !recipe.isArchived) &&
      (!favoritesOnly || recipe.isFavorite) &&
      (!cuisine || recipe.cuisine === cuisine) &&
      (recipe.name.toLowerCase().includes(query) || recipe.cuisine?.toLowerCase().includes(query)),
  );
}
