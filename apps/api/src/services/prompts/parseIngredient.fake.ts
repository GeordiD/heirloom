import type { ParsedIngredient } from '#src/schemas/ingredientSchema';

/** A leading number is the quantity and the rest is the name. Unit and note are always null. */
export async function parseIngredientFake(
  rawIngredient: string,
): Promise<{ parsed: ParsedIngredient }> {
  const match = /^(\d+(?:\.\d+)?)\s+(.+)$/.exec(rawIngredient.trim());
  return {
    parsed: {
      quantity: match?.[1] ?? null,
      unit: null,
      name: match?.[2] ?? rawIngredient.trim(),
      note: null,
    },
  };
}
