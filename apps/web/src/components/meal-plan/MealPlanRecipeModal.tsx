import { getApiClient } from '#/server/api-client';
import { Button } from '#/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog';
import { Input } from '#/components/ui/input';
import type { MealType } from '@heirloom/api';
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
  const [search, setSearch] = useState('');
  const [selectedRecipeIds, setSelectedRecipeIds] = useState<number[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const { data: recipes = [] } = useQuery({
    queryKey: ['recipes'] as const,
    queryFn: () => parseResponse(getApiClient().api.v1.recipes.$get()),
  });

  const filtered = search
    ? recipes.filter((r) => r.name.toLowerCase().includes(search.toLowerCase()))
    : recipes;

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
    const customText = search.trim() || 'Leftovers';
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
    setSearch('');
    setSelectedRecipeIds([]);
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && handleClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Select Recipes</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <Input
            placeholder="Search recipes..."
            data-testid="meal-picker-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <Button
            variant="outline"
            className="w-full"
            disabled={isSaving}
            data-testid="meal-picker-add-custom"
            onClick={() => void handleAddWithoutRecipe()}
          >
            <Plus size={16} />
            Add &ldquo;{search.trim() || 'Leftovers'}&rdquo; without recipe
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
                  <input
                    type="checkbox"
                    checked={selectedRecipeIds.includes(recipe.id)}
                    onChange={() => toggleRecipe(recipe.id)}
                    className="size-5 shrink-0 accent-primary"
                  />
                  <div className="flex-1">
                    <div className="font-medium text-foreground">{recipe.name}</div>
                    {recipe.cuisine && (
                      <div className="text-sm text-muted-foreground">{recipe.cuisine}</div>
                    )}
                  </div>
                </label>
              ))
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" disabled={isSaving} onClick={handleClose}>
            Cancel
          </Button>
          <Button
            disabled={isSaving || selectedRecipeIds.length === 0}
            data-testid="meal-picker-add"
            onClick={() => void handleSelect()}
          >
            {selectedRecipeIds.length > 0 ? `Add (${selectedRecipeIds.length})` : 'Add'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
