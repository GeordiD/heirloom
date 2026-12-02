import { getApiClient } from '#/api/client';
import { checkResponse, readJson } from '#/api/response';
import type {
  ReplaceShoppingListRequest,
  UpdateShoppingListItemRequest,
} from '@heirloom/api-contract';

export async function fetchShoppingList() {
  return readJson(await getApiClient().api.v1['shopping-list'].$get());
}

export async function fetchShoppingListCreationData() {
  return readJson(await getApiClient().api.v1['shopping-list']['creation-data'].$get());
}

export async function replaceShoppingList(json: ReplaceShoppingListRequest) {
  return readJson(await getApiClient().api.v1['shopping-list'].$put({ json }));
}

export async function addShoppingListItem(ingredientText: string) {
  const response = await getApiClient().api.v1['shopping-list'].items.$post({
    json: { ingredientText },
  });
  return readJson(response);
}

export async function updateShoppingListItem({
  id,
  ...json
}: UpdateShoppingListItemRequest & { id: number }) {
  const response = await getApiClient().api.v1['shopping-list'].items[':id'].$patch({
    param: { id: String(id) },
    json,
  });
  return readJson(response);
}

export async function deleteShoppingListItem(id: number) {
  const response = await getApiClient().api.v1['shopping-list'].items[':id'].$delete({
    param: { id: String(id) },
  });
  checkResponse(response);
}
