import { getApiClient } from '#/server/api-client';
import { Button } from '#/components/ui/button';
import { Input } from '#/components/ui/input';
import type { ShoppingListItemInput } from '@heirloom/api';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { parseResponse } from 'hono/client';

const creationDataQueryOptions = {
  queryKey: ['shopping-list-creation-data'] as const,
  queryFn: () => parseResponse(getApiClient().api.v1['shopping-list']['creation-data'].$get()),
};

export const Route = createFileRoute('/list/create')({
  loader: ({ context: { queryClient } }) => queryClient.fetchQuery(creationDataQueryOptions),
  component: CreateShoppingListPage,
});

type SelectableIngredient = {
  id: number;
  text: string;
  selected: boolean;
};

type RecipeStep = {
  recipeId: number;
  name: string;
  ingredients: SelectableIngredient[];
  additionalIngredients: SelectableIngredient[];
  nextAdditionalId: number;
};

type CustomMealStep = {
  mealId: number;
  name: string;
  ingredients: SelectableIngredient[];
  nextIngredientId: number;
};

function CreateShoppingListPage() {
  const navigate = useNavigate();
  const { data, isPending, error } = useQuery(creationDataQueryOptions);

  const [recipeSteps, setRecipeSteps] = useState<RecipeStep[]>(() =>
    (data?.recipes ?? []).map((recipe) => ({
      recipeId: recipe.id,
      name: recipe.name,
      ingredients: recipe.ingredients.map((ing) => ({
        id: ing.id,
        text: ing.text,
        selected: false,
      })),
      additionalIngredients: [],
      nextAdditionalId: 1,
    })),
  );

  const [customMealSteps, setCustomMealSteps] = useState<CustomMealStep[]>(() =>
    (data?.customMeals ?? []).map((meal) => ({
      mealId: meal.mealId,
      name: meal.name,
      ingredients: [],
      nextIngredientId: 1,
    })),
  );

  const [manualItems, setManualItems] = useState<SelectableIngredient[]>(() =>
    (data?.manualItems ?? []).map((item) => ({
      id: item.id,
      text: item.ingredientText,
      selected: true,
    })),
  );

  const [currentStep, setCurrentStep] = useState(0);
  const [additionalIngredientText, setAdditionalIngredientText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const hasManualItemsStep = manualItems.length > 0;
  const totalSteps = recipeSteps.length + customMealSteps.length + (hasManualItemsStep ? 1 : 0);
  const isFirstStep = currentStep === 0;
  const isLastStep = currentStep === totalSteps - 1;
  const isRecipeStep = currentStep < recipeSteps.length;
  const isCustomMealStep =
    !isRecipeStep && currentStep < recipeSteps.length + customMealSteps.length;
  const currentRecipe = isRecipeStep ? recipeSteps[currentStep] : null;
  const currentCustomMeal = isCustomMealStep
    ? customMealSteps[currentStep - recipeSteps.length]
    : null;
  const isManualItemsStep = hasManualItemsStep && !isRecipeStep && !isCustomMealStep;

  function goBack() {
    if (!isFirstStep) {
      setAdditionalIngredientText('');
      setCurrentStep((s) => s - 1);
    }
  }

  async function goNext() {
    if (isLastStep) {
      await finish();
    } else {
      setAdditionalIngredientText('');
      setCurrentStep((s) => s + 1);
    }
  }

  // Recipe ingredient actions
  function toggleIngredient(ingredientId: number) {
    if (currentRecipe === null) return;
    setRecipeSteps((steps) =>
      steps.map((step, i) =>
        i !== currentStep
          ? step
          : {
              ...step,
              ingredients: step.ingredients.map((ing) =>
                ing.id === ingredientId ? { ...ing, selected: !ing.selected } : ing,
              ),
            },
      ),
    );
  }

  function updateIngredientText(ingredientId: number, text: string) {
    if (currentRecipe === null) return;
    setRecipeSteps((steps) =>
      steps.map((step, i) =>
        i !== currentStep
          ? step
          : {
              ...step,
              ingredients: step.ingredients.map((ing) =>
                ing.id === ingredientId ? { ...ing, text } : ing,
              ),
            },
      ),
    );
  }

  function addAdditionalIngredient() {
    const trimmed = additionalIngredientText.trim();
    if (currentRecipe === null || !trimmed) return;
    setRecipeSteps((steps) =>
      steps.map((step, i) =>
        i !== currentStep
          ? step
          : {
              ...step,
              additionalIngredients: [
                ...step.additionalIngredients,
                { id: step.nextAdditionalId, text: trimmed, selected: true },
              ],
              nextAdditionalId: step.nextAdditionalId + 1,
            },
      ),
    );
    setAdditionalIngredientText('');
  }

  function toggleAdditionalIngredient(ingredientId: number) {
    if (currentRecipe === null) return;
    setRecipeSteps((steps) =>
      steps.map((step, i) =>
        i !== currentStep
          ? step
          : {
              ...step,
              additionalIngredients: step.additionalIngredients.map((ing) =>
                ing.id === ingredientId ? { ...ing, selected: !ing.selected } : ing,
              ),
            },
      ),
    );
  }

  function updateAdditionalIngredientText(ingredientId: number, text: string) {
    if (currentRecipe === null) return;
    setRecipeSteps((steps) =>
      steps.map((step, i) =>
        i !== currentStep
          ? step
          : {
              ...step,
              additionalIngredients: step.additionalIngredients.map((ing) =>
                ing.id === ingredientId ? { ...ing, text } : ing,
              ),
            },
      ),
    );
  }

  // Custom meal ingredient actions
  function addCustomIngredient() {
    if (currentCustomMeal === null) return;
    const customMealIndex = currentStep - recipeSteps.length;
    setCustomMealSteps((steps) =>
      steps.map((step, i) =>
        i !== customMealIndex
          ? step
          : {
              ...step,
              ingredients: [
                ...step.ingredients,
                { id: step.nextIngredientId, text: '', selected: true },
              ],
              nextIngredientId: step.nextIngredientId + 1,
            },
      ),
    );
  }

  function toggleCustomIngredient(ingredientId: number) {
    if (currentCustomMeal === null) return;
    const customMealIndex = currentStep - recipeSteps.length;
    setCustomMealSteps((steps) =>
      steps.map((step, i) =>
        i !== customMealIndex
          ? step
          : {
              ...step,
              ingredients: step.ingredients.map((ing) =>
                ing.id === ingredientId ? { ...ing, selected: !ing.selected } : ing,
              ),
            },
      ),
    );
  }

  function updateCustomIngredientText(ingredientId: number, text: string) {
    if (currentCustomMeal === null) return;
    const customMealIndex = currentStep - recipeSteps.length;
    setCustomMealSteps((steps) =>
      steps.map((step, i) =>
        i !== customMealIndex
          ? step
          : {
              ...step,
              ingredients: step.ingredients.map((ing) =>
                ing.id === ingredientId ? { ...ing, text } : ing,
              ),
            },
      ),
    );
  }

  function removeCustomIngredient(ingredientId: number) {
    if (currentCustomMeal === null) return;
    const customMealIndex = currentStep - recipeSteps.length;
    setCustomMealSteps((steps) =>
      steps.map((step, i) =>
        i !== customMealIndex
          ? step
          : {
              ...step,
              ingredients: step.ingredients.filter((ing) => ing.id !== ingredientId),
            },
      ),
    );
  }

  // Manual (carried-over) item actions
  function toggleManualItem(itemId: number) {
    setManualItems((items) =>
      items.map((item) => (item.id === itemId ? { ...item, selected: !item.selected } : item)),
    );
  }

  async function finish() {
    if (!data) return;
    setSubmitting(true);

    try {
      const items: ShoppingListItemInput[] = [];

      for (const step of recipeSteps) {
        for (const ing of step.ingredients) {
          if (ing.selected) {
            items.push({ recipeId: step.recipeId, mealId: null, ingredientText: ing.text });
          }
        }
        for (const ing of step.additionalIngredients) {
          if (ing.selected && ing.text.trim()) {
            items.push({ recipeId: step.recipeId, mealId: null, ingredientText: ing.text });
          }
        }
      }

      for (const step of customMealSteps) {
        for (const ing of step.ingredients) {
          if (ing.selected && ing.text.trim()) {
            items.push({ recipeId: null, mealId: step.mealId, ingredientText: ing.text });
          }
        }
      }

      for (const item of manualItems) {
        if (item.selected && item.text.trim()) {
          items.push({ recipeId: null, mealId: null, ingredientText: item.text });
        }
      }

      if (items.length > 0) {
        await parseResponse(
          getApiClient().api.v1['shopping-list'].$put({
            json: { mealPlanId: data.mealPlanId, items },
          }),
        );
      }

      await navigate({ to: '/list' });
    } catch (err) {
      console.error('Failed to create shopping list:', err);
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex h-[calc(100dvh-var(--top-bar-offset))] max-w-2xl flex-col">
      <header className="flex shrink-0 items-baseline justify-between gap-3 border-b px-4 py-4">
        <h1 className="text-2xl font-bold text-foreground">Select Ingredients</h1>
        {totalSteps > 0 && (
          <span data-testid="create-progress" className="shrink-0 text-sm text-muted-foreground">
            Step {currentStep + 1} of {totalSteps}
          </span>
        )}
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 py-6">
        {isPending ? (
          <div className="flex justify-center py-12">
            <div className="text-muted-foreground">Loading recipes...</div>
          </div>
        ) : error ? (
          <div className="py-12 text-center text-destructive">
            <p>Failed to load meal plan. Please try again later.</p>
          </div>
        ) : totalSteps === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="mb-4 text-lg text-muted-foreground">No meals in your meal plan</p>
            <Button asChild>
              <Link to="/">Go to Meal Plan</Link>
            </Button>
          </div>
        ) : currentRecipe !== null ? (
          <Step title={currentRecipe.name} description="Select ingredients to add to list">
            {currentRecipe.ingredients.map((ingredient) => (
              <IngredientRow
                key={ingredient.id}
                selected={ingredient.selected}
                onToggle={() => toggleIngredient(ingredient.id)}
              >
                <Input
                  value={ingredient.text}
                  data-testid="create-ingredient-text"
                  onChange={(e) => updateIngredientText(ingredient.id, e.target.value)}
                />
              </IngredientRow>
            ))}

            {currentRecipe.ingredients.length === 0 &&
              currentRecipe.additionalIngredients.length === 0 && (
                <div className="py-8 text-center text-muted-foreground">
                  No ingredients available for this recipe
                </div>
              )}

            {currentRecipe.additionalIngredients.map((ingredient) => (
              <IngredientRow
                key={`additional-${ingredient.id}`}
                selected={ingredient.selected}
                onToggle={() => toggleAdditionalIngredient(ingredient.id)}
              >
                <Input
                  value={ingredient.text}
                  onChange={(e) => updateAdditionalIngredientText(ingredient.id, e.target.value)}
                />
              </IngredientRow>
            ))}

            <form
              className="flex items-center gap-2 pl-8"
              onSubmit={(e) => {
                e.preventDefault();
                addAdditionalIngredient();
              }}
            >
              <Input
                value={additionalIngredientText}
                placeholder="Additional ingredient..."
                data-testid="create-additional-input"
                onChange={(e) => setAdditionalIngredientText(e.target.value)}
              />
              <Button
                type="submit"
                variant="outline"
                size="icon"
                aria-label="Add ingredient"
                data-testid="create-additional-add"
                disabled={!additionalIngredientText.trim()}
              >
                <Plus />
              </Button>
            </form>
          </Step>
        ) : currentCustomMeal !== null ? (
          <Step
            title={currentCustomMeal.name}
            description="Add any ingredients you need for this meal"
          >
            {currentCustomMeal.ingredients.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">
                No ingredients added yet.
              </div>
            ) : (
              currentCustomMeal.ingredients.map((ingredient) => (
                <IngredientRow
                  key={ingredient.id}
                  selected={ingredient.selected}
                  onToggle={() => toggleCustomIngredient(ingredient.id)}
                >
                  <Input
                    value={ingredient.text}
                    placeholder="Enter ingredient..."
                    data-testid="create-ingredient-text"
                    onChange={(e) => updateCustomIngredientText(ingredient.id, e.target.value)}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Remove ingredient"
                    onClick={() => removeCustomIngredient(ingredient.id)}
                  >
                    <Trash2 />
                  </Button>
                </IngredientRow>
              ))
            )}

            <Button
              variant="outline"
              className="self-start"
              data-testid="create-custom-add"
              onClick={addCustomIngredient}
            >
              <Plus />
              Add Ingredient
            </Button>
          </Step>
        ) : isManualItemsStep ? (
          <Step
            title="Previous Items"
            description="Items you added by hand to your last list that are still unchecked. Unselect any you don't want to carry over."
          >
            {manualItems.map((item) => (
              <IngredientRow
                key={item.id}
                selected={item.selected}
                onToggle={() => toggleManualItem(item.id)}
              >
                <span data-testid="create-ingredient-text" className="text-foreground">
                  {item.text}
                </span>
              </IngredientRow>
            ))}
          </Step>
        ) : null}
      </main>

      <footer className="shrink-0 bg-background border-t border-border px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex gap-3">
          {!isFirstStep && (
            <Button
              variant="outline"
              size="lg"
              className="flex-1"
              disabled={submitting}
              data-testid="create-back"
              onClick={() => goBack()}
            >
              Back
            </Button>
          )}
          <Button
            size="lg"
            className={isFirstStep ? 'w-full' : 'flex-1'}
            disabled={submitting || isPending || totalSteps === 0}
            data-testid="create-next"
            onClick={() => void goNext()}
          >
            {submitting ? 'Saving...' : isLastStep ? 'Finish' : 'Next'}
          </Button>
        </div>
      </footer>
    </div>
  );
}

type StepProps = { title: string; description: string; children: React.ReactNode };

function Step({ title, description, children }: StepProps) {
  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-1">
        <h2 data-testid="create-step-title" className="text-xl font-bold text-foreground">
          {title}
        </h2>
        <p className="text-muted-foreground">{description}</p>
      </div>
      <div className="flex flex-col gap-3">{children}</div>
    </div>
  );
}

type IngredientRowProps = { selected: boolean; onToggle: () => void; children: React.ReactNode };

function IngredientRow({ selected, onToggle, children }: IngredientRowProps) {
  return (
    <label data-testid="create-ingredient" className="flex items-center gap-3">
      <input
        type="checkbox"
        data-testid="create-ingredient-toggle"
        checked={selected}
        onChange={onToggle}
        className="size-5 shrink-0 cursor-pointer accent-primary"
      />
      <div className="flex min-w-0 flex-1 items-center gap-2">{children}</div>
    </label>
  );
}
