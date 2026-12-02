import type {
  AddRecipeByUrlInput,
  AddRecipeManuallyInput,
  ProcessRecipeUploadInput,
  UploadRecipeFileInput,
  UploadRecipePhotosInput,
} from '@heirloom/api-contract';
import { getApiClient } from './client';
import { readJson } from './response';

export async function addRecipeByUrl(input: AddRecipeByUrlInput) {
  return readJson(await getApiClient().api.v1['recipe-imports'].url.$post({ json: input }));
}

export async function addRecipeManually(input: AddRecipeManuallyInput) {
  return readJson(await getApiClient().api.v1['recipe-imports'].manual.$post({ json: input }));
}

export async function uploadRecipeFile(input: UploadRecipeFileInput) {
  return readJson(await getApiClient().api.v1['recipe-imports'].file.upload.$post({ json: input }));
}

export async function processRecipeFile(input: ProcessRecipeUploadInput) {
  return readJson(
    await getApiClient().api.v1['recipe-imports'].file.process.$post({ json: input }),
  );
}

export async function uploadRecipePhotos(input: UploadRecipePhotosInput) {
  return readJson(
    await getApiClient().api.v1['recipe-imports'].photos.upload.$post({ json: input }),
  );
}

export async function processRecipePhotos(input: ProcessRecipeUploadInput) {
  return readJson(
    await getApiClient().api.v1['recipe-imports'].photos.process.$post({ json: input }),
  );
}
