import type { RecipeDetailParams } from '@heirloom/api-contract';
import { getApiClient } from './client';
import { checkResponse, readJson } from './response';

export async function fetchRecipes() {
  return readJson(await getApiClient().api.v1.recipes.$get());
}

export async function fetchRecipeById(params: RecipeDetailParams) {
  const response = await getApiClient().api.v1.recipes[':id'].$get({ param: params });
  if (response.status === 404) return null;
  return readJson(response);
}

export async function updateRecipeName(id: number, name: string) {
  const response = await getApiClient().api.v1.recipes[':id'].$patch({
    param: { id: String(id) },
    json: { name },
  });
  checkResponse(response);
}

export async function deleteRecipe(id: number) {
  const response = await getApiClient().api.v1.recipes[':id'].$delete({
    param: { id: String(id) },
  });
  checkResponse(response);
}

export async function markIngredientDoNotUse(id: number, value = true) {
  const response = await getApiClient().api.v1.recipes.ingredients[':id'].$patch({
    param: { id: String(id) },
    json: { value },
  });
  checkResponse(response);
}

export async function upsertIngredientSubstitution(id: number, ingredient: string) {
  const response = await getApiClient().api.v1.recipes.ingredients[':id'].substitution.$put({
    param: { id: String(id) },
    json: { ingredient },
  });
  checkResponse(response);
}
