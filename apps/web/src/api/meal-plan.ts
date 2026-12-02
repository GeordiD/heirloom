import { getApiClient } from '#/api/client';
import { checkResponse, readJson } from '#/api/response';
import type { AddMealRequest, UpdateMealCustomTextRequest } from '@heirloom/api-contract';

export async function fetchMealPlan() {
  return readJson(await getApiClient().api.v1['meal-plan'].$get());
}

export async function addMealToDay({ dayId, ...json }: AddMealRequest & { dayId: number }) {
  const response = await getApiClient().api.v1['meal-plan'].days[':id'].meals.$post({
    param: { id: String(dayId) },
    json,
  });
  return readJson(response);
}

export async function updateMealCustomText({
  mealId,
  ...json
}: UpdateMealCustomTextRequest & { mealId: number }) {
  const response = await getApiClient().api.v1['meal-plan'].meals[':id'].$patch({
    param: { id: String(mealId) },
    json,
  });
  checkResponse(response);
}

export async function removeMeal(mealId: number) {
  const response = await getApiClient().api.v1['meal-plan'].meals[':id'].$delete({
    param: { id: String(mealId) },
  });
  checkResponse(response);
}

export async function clearAllMeals() {
  checkResponse(await getApiClient().api.v1['meal-plan'].meals.$delete());
}
