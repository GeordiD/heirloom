import type { RecipeData } from '#src/schemas/recipeSchema';
import { recipeSchema } from '#src/schemas/recipeSchema';
import { llmService } from '#src/services/llmService';
import { createError } from '#src/utils/createError';
import { env } from '#src/env';
import { extractRecipeFake } from './extractRecipe.fake';

export const RECIPE_EXTRACTION_GUIDELINES = `Guidelines:
- Extract ingredients as individual items, preserving quantities and descriptions
- Extract instructions as numbered steps in order
- Include timing information if present
- Be precise and don't add information not in the content
- If information is not available, omit that field
- For the notes, you should paraphrase any additional information provided in the recipe concisely (< 200 char per note)`;

async function extractRecipeWithLlm(content: string): Promise<{ recipe: RecipeData }> {
  const prompt = `Extract recipe information from the provided content.

${RECIPE_EXTRACTION_GUIDELINES}

Content:
<content>
${content}
</content>`;

  try {
    const result = await llmService.generateObject({
      schema: recipeSchema,
      prompt,
    });

    return { recipe: result.object };
  } catch (error) {
    console.error(error);
    throw createError({
      statusCode: 500,
      statusMessage: `Failed to extract recipe: ${
        error instanceof Error ? error.message : 'Unknown error'
      }`,
    });
  }
}

export const extractRecipe = env.LLM_MODE === 'fake' ? extractRecipeFake : extractRecipeWithLlm;
