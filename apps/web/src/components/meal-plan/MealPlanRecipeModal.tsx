import { getApiClient } from '#/server/api-client';
import type { MealType } from '@heirloom/api';
import { emptyRecipeFilters, filterRecipes } from '#/components/recipe-filters/filterRecipes';
import { RecipeFilters } from '#/components/recipe-filters/RecipeFilters';
import { ArchivedBadge } from '#/components/recipe/ArchivedBadge';
import { FavoriteStar } from '#/components/recipe/FavoriteStar';
import { ModalFooter } from '#/components/ui/ModalFooter';
import { Button, Modal, Checkbox } from '@mantine/core';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { parseResponse } from 'hono/client';
import { Plus } from 'lucide-react';
import { useState } from 'react';

interface Props {
  open: boolean;
  onClose: () => void;
  dayId: number;
  mealType: MealType;
}

export function MealPlanRecipeModal({ open, onClose, dayId, mealType }: Props) {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState(emptyRecipeFilters);
  const [selectedRecipeIds, setSelectedRecipeIds] = useState<number[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const { data: recipes = [] } = useQuery({
    queryKey: ['recipes'] as const,
    queryFn: () => parseResponse(getApiClient().api.v1.recipes.$get()),
  });

  const filtered = filterRecipes(recipes, filters);

  function toggleRecipe(recipeId: number) {
    setSelectedRecipeIds((prev) =>
      prev.includes(recipeId) ? prev.filter((id) => id !== recipeId) : [...prev, recipeId],
    );
  }

  async function handleSelect() {
    setIsSaving(true);
    try {
      for (const recipeId of selectedRecipeIds) {
        await parseResponse(
          getApiClient().api.v1['meal-plan'].days[':id'].meals.$post({
            param: { id: String(dayId) },
            json: { mealType, recipeId },
          }),
        );
      }
      await queryClient.invalidateQueries({ queryKey: ['meal-plan'] });
      handleClose();
    } catch (err) {
      console.error('Failed to add recipes:', err);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleAddWithoutRecipe() {
    const customText = filters.search.trim() || 'Leftovers';
    setIsSaving(true);
    try {
      await parseResponse(
        getApiClient().api.v1['meal-plan'].days[':id'].meals.$post({
          param: { id: String(dayId) },
          json: { mealType, customText },
        }),
      );
      await queryClient.invalidateQueries({ queryKey: ['meal-plan'] });
      handleClose();
    } catch (err) {
      console.error('Failed to add custom meal:', err);
    } finally {
      setIsSaving(false);
    }
  }

  function handleClose() {
    setFilters(emptyRecipeFilters);
    setSelectedRecipeIds([]);
    onClose();
  }

  return (
    <Modal opened={open} onClose={handleClose} title="Select Recipes">
      {/* The padding keeps the sticky modal header off the filters' focus rings. */}
      <div className="space-y-4 pt-1">
        <RecipeFilters recipes={recipes} value={filters} onChange={setFilters} />

        <Button
          variant="default"
          fullWidth
          disabled={isSaving}
          leftSection={<Plus size={16} />}
          data-testid="meal-picker-add-custom"
          onClick={() => void handleAddWithoutRecipe()}
        >
          Add &ldquo;{filters.search.trim() || 'Leftovers'}&rdquo; without recipe
        </Button>

        <div className="-mx-3 max-h-96 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">No recipes found</div>
          ) : (
            filtered.map((recipe) => (
              <label
                key={recipe.id}
                data-testid="meal-picker-recipe"
                className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 transition-colors hover:bg-accent has-checked:bg-muted"
              >
                <Checkbox
                  checked={selectedRecipeIds.includes(recipe.id)}
                  onChange={() => toggleRecipe(recipe.id)}
                />
                <div className="flex-1">
                  <div className="font-medium text-foreground">{recipe.name}</div>
                  {recipe.cuisine && (
                    <div className="text-sm text-muted-foreground">{recipe.cuisine}</div>
                  )}
                  {recipe.isArchived && <ArchivedBadge />}
                </div>
                {recipe.isFavorite && <FavoriteStar />}
              </label>
            ))
          )}
        </div>
      </div>

      <ModalFooter>
        <Button variant="subtle" color="gray" disabled={isSaving} onClick={handleClose}>
          Cancel
        </Button>
        <Button
          disabled={isSaving || selectedRecipeIds.length === 0}
          data-testid="meal-picker-add"
          onClick={() => void handleSelect()}
        >
          {selectedRecipeIds.length > 0 ? `Add (${selectedRecipeIds.length})` : 'Add'}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
