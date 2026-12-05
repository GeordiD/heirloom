import type { JobEventEmitter } from '#src/jobs/helpers/jobContext';
import { job } from '#src/jobs/helpers/job';
import { step } from '#src/jobs/helpers/step';
import { compressPhotos } from './compressPhotos';
import { extractFileContent } from './extractFileContent';
import type { MappedIngredientGroup } from './processIngredients';
import { processIngredients } from './processIngredients';
import { saveRecipe } from './saveRecipe';
import { scrapeAndCleanContent } from './scrapeAndCleanContent';
import type { RecipeData } from '#src/schemas/recipeSchema';
import { extractRecipe } from '#src/services/prompts/extractRecipe';
import { extractRecipeFromPhotos } from '#src/services/prompts/extractRecipeFromPhotos';

export interface RecipeDataWithMappedIngredients extends Omit<RecipeData, 'ingredients'> {
  ingredients: MappedIngredientGroup[];
}

export type RecipeImportResult = { id: number };

type AddRecipeManuallyInput = {
  name: string;
  ingredients: string[];
  instructions: string[];
};

export async function addRecipeByUrl(
  url: string,
  onEvent?: JobEventEmitter,
): Promise<RecipeImportResult> {
  const result = await job(
    'add-recipe',
    async () => {
      const cleanedContent = await step('scrape-data', scrapeAndCleanContent, url);

      const { recipe } = await step('extract-recipe', extractRecipe, cleanedContent);

      const mappedIngredientGroups = await processIngredients(recipe);

      const { ingredients: _, ...restOfRecipe } = recipe;

      const mappedRecipe: RecipeDataWithMappedIngredients = {
        ...restOfRecipe,
        ingredients: mappedIngredientGroups,
      };

      return saveRecipe(mappedRecipe, url);
    },
    onEvent,
  );

  return result.result;
}

export async function addRecipeByPhoto(
  uploadId: string,
  onEvent?: JobEventEmitter,
): Promise<RecipeImportResult> {
  const result = await job(
    'add-recipe-photo',
    async () => {
      const compressedDir = await step('compress-photos', compressPhotos, uploadId);
      const { recipe } = await step('extract-recipe', extractRecipeFromPhotos, compressedDir);

      const mappedIngredientGroups = await processIngredients(recipe);
      const { ingredients: _, ...restOfRecipe } = recipe;

      const mappedRecipe: RecipeDataWithMappedIngredients = {
        ...restOfRecipe,
        ingredients: mappedIngredientGroups,
      };

      return saveRecipe(mappedRecipe, '');
    },
    onEvent,
  );

  return result.result;
}

export async function addRecipeManually({
  name,
  ingredients,
  instructions,
}: AddRecipeManuallyInput): Promise<RecipeImportResult> {
  const { result } = await job('add-recipe-manual', async () => {
    const mappedIngredientGroups = await processIngredients({
      ingredients: [{ items: ingredients }],
    });

    const mappedRecipe: RecipeDataWithMappedIngredients = {
      name,
      ingredients: mappedIngredientGroups,
      instructions: instructions.length > 0 ? instructions : ['Cook it!'],
    };

    return saveRecipe(mappedRecipe, '');
  });

  return result;
}

export async function addRecipeByFile(
  uploadId: string,
  onEvent?: JobEventEmitter,
): Promise<RecipeImportResult> {
  const result = await job(
    'add-recipe-file',
    async () => {
      const content = await step('extract-file-content', extractFileContent, uploadId);
      const { recipe } = await step('extract-recipe', extractRecipe, content);

      const mappedIngredientGroups = await processIngredients(recipe);
      const { ingredients: _, ...restOfRecipe } = recipe;

      const mappedRecipe: RecipeDataWithMappedIngredients = {
        ...restOfRecipe,
        ingredients: mappedIngredientGroups,
      };

      return saveRecipe(mappedRecipe, '');
    },
    onEvent,
  );

  return result.result;
}
