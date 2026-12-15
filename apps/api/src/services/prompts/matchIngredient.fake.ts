import type { IngredientMatch } from '#src/schemas/ingredientSchema';

/** Never matches an existing ingredient, so the parsed name becomes a new standardized one. */
export async function matchIngredientFake({
  parsedName,
}: {
  parsedName: string;
  candidates: { id: number; name: string }[];
}): Promise<{ match: IngredientMatch }> {
  return { match: { matchedId: null, standardizedName: parsedName, confidence: 'high' } };
}
