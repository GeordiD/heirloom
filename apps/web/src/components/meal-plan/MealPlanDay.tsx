import type { MealPlanDay as MealPlanDayType } from '@heirloom/api';
import { Card } from '@mantine/core';
import { MealPlanMealSlot } from './MealPlanMealSlot';

interface Props {
  day: MealPlanDayType;
}

export function MealPlanDay({ day }: Props) {
  return (
    <Card
      withBorder
      data-testid="meal-plan-day"
      data-day-of-week={day.dayOfWeek}
      className="flex flex-col gap-2 px-4 py-3"
    >
      <h2 className="font-semibold text-foreground capitalize">{day.dayOfWeek}</h2>
      <MealPlanMealSlot dayId={day.id} mealType="lunch" meals={day.lunch} />
      <MealPlanMealSlot dayId={day.id} mealType="dinner" meals={day.dinner} />
    </Card>
  );
}
