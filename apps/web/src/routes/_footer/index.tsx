import { Page } from '#/components/Page';
import { MealPlanDay } from '#/components/meal-plan/MealPlanDay';
import { getApiClient } from '#/server/api-client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { Button } from '@mantine/core';
import { parseResponse } from 'hono/client';

const mealPlanQueryOptions = {
  queryKey: ['meal-plan'] as const,
  queryFn: () => parseResponse(getApiClient().api.v1['meal-plan'].$get()),
};

export const Route = createFileRoute('/_footer/')({
  loader: ({ context: { queryClient } }) => queryClient.ensureQueryData(mealPlanQueryOptions),
  component: MealPlanPage,
});

function MealPlanPage() {
  const queryClient = useQueryClient();
  const { data: mealPlan, isPending, error } = useQuery(mealPlanQueryOptions);

  async function handleClearAll() {
    if (!window.confirm('Clear all meals from this week?')) return;
    try {
      await parseResponse(getApiClient().api.v1['meal-plan'].meals.$delete());
      await queryClient.invalidateQueries({ queryKey: ['meal-plan'] });
    } catch (err) {
      console.error('Failed to clear meals:', err);
    }
  }

  return (
    <Page title="Meal Plan">
      {isPending && !mealPlan ? (
        <div className="flex justify-center py-12">
          <div className="text-muted-foreground">Loading meal plan...</div>
        </div>
      ) : error && !mealPlan ? (
        <div className="py-12 text-center text-destructive">
          <p>Failed to load meal plan. Please try again later.</p>
        </div>
      ) : mealPlan ? (
        <div className="space-y-3">
          {mealPlan.days.map((day) => (
            <MealPlanDay key={day.id} day={day} />
          ))}
        </div>
      ) : null}

      <div className="mt-6 flex gap-3">
        <Button
          variant="default"
          size="lg"
          data-testid="meal-plan-clear"
          onClick={() => void handleClearAll()}
        >
          Clear All
        </Button>
        <Button
          component={Link}
          to="/list/create"
          size="lg"
          className="flex-1"
          data-testid="meal-plan-create-list"
        >
          Create Shopping List
        </Button>
      </div>
    </Page>
  );
}
