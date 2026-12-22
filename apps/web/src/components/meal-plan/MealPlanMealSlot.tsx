import { getApiClient } from '#/server/api-client';
import type { MealPlanMeal, MealType } from '@heirloom/api';
import { ActionIcon, TextInput } from '@mantine/core';
import { useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { parseResponse } from 'hono/client';
import { Check, Pencil, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { MealPlanRecipeModal } from './MealPlanRecipeModal';

interface Props {
  dayId: number;
  mealType: MealType;
  meals: MealPlanMeal[];
}

export function MealPlanMealSlot({ dayId, mealType, meals }: Props) {
  const queryClient = useQueryClient();
  const label = mealType === 'lunch' ? 'L' : 'D';

  const [editingMealId, setEditingMealId] = useState<number | null>(null);
  const [editingText, setEditingText] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  function startEditing(meal: MealPlanMeal) {
    setEditingMealId(meal.id);
    setEditingText(meal.customText ?? '');
  }

  function cancelEditing() {
    setEditingMealId(null);
    setEditingText('');
  }

  async function saveEditing(mealId: number) {
    const trimmed = editingText.trim();
    if (!trimmed) {
      cancelEditing();
      return;
    }
    try {
      await parseResponse(
        getApiClient().api.v1['meal-plan'].meals[':id'].$patch({
          param: { id: String(mealId) },
          json: { customText: trimmed },
        }),
      );
      await queryClient.invalidateQueries({ queryKey: ['meal-plan'] });
    } catch (err) {
      console.error('Failed to update meal:', err);
    } finally {
      setEditingMealId(null);
      setEditingText('');
    }
  }

  async function handleRemoveMeal(mealId: number) {
    try {
      await parseResponse(
        getApiClient().api.v1['meal-plan'].meals[':id'].$delete({
          param: { id: String(mealId) },
        }),
      );
      await queryClient.invalidateQueries({ queryKey: ['meal-plan'] });
    } catch (err) {
      console.error('Failed to remove meal:', err);
    }
  }

  return (
    <div data-testid="meal-slot" data-meal-type={mealType} className="flex items-start gap-2">
      <span className="w-6 shrink-0 pt-1.5 font-medium text-foreground">{label}</span>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {meals.length === 0 && <span className="py-2 text-sm text-muted-foreground/60">—</span>}
        {meals.map((meal) => (
          <div
            key={meal.id}
            data-testid="meal"
            className="flex min-h-9 items-center gap-1 rounded-md bg-muted pl-3 text-sm"
          >
            {meal.recipeId ? (
              <Link
                to="/recipes/$id"
                params={{ id: String(meal.recipeId) }}
                className="flex-1 py-2 text-foreground hover:text-primary"
              >
                {meal.recipeName}
              </Link>
            ) : editingMealId === meal.id ? (
              <TextInput
                value={editingText}
                aria-label="Meal name"
                data-testid="meal-edit-input"
                size="xs"
                className="min-w-0 flex-1"
                autoFocus
                onChange={(e) => setEditingText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void saveEditing(meal.id);
                  if (e.key === 'Escape') cancelEditing();
                }}
                onBlur={cancelEditing}
              />
            ) : (
              <button
                type="button"
                data-testid="meal-edit"
                className="flex flex-1 items-center gap-2 py-2 text-left text-foreground hover:text-primary"
                onClick={() => startEditing(meal)}
              >
                <Pencil size={14} className="shrink-0 text-muted-foreground" />
                {meal.customText}
              </button>
            )}

            {editingMealId === meal.id ? (
              <ActionIcon
                variant="subtle"
                color="gray"
                size="lg"
                aria-label="Save meal"
                data-testid="meal-save"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => void saveEditing(meal.id)}
              >
                <Check size={16} />
              </ActionIcon>
            ) : (
              <ActionIcon
                variant="subtle"
                color="gray"
                size="lg"
                aria-label="Remove meal"
                data-testid="meal-slot-remove"
                onClick={() => void handleRemoveMeal(meal.id)}
              >
                <X size={16} />
              </ActionIcon>
            )}
          </div>
        ))}
      </div>

      <ActionIcon
        variant="subtle"
        color="gray"
        size="lg"
        aria-label={`Add ${mealType}`}
        data-testid="meal-slot-add"
        onClick={() => setModalOpen(true)}
      >
        <Plus size={16} />
      </ActionIcon>

      <MealPlanRecipeModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        dayId={dayId}
        mealType={mealType}
      />
    </div>
  );
}
