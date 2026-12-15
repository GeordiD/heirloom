import { Card } from '#/components/ui/card';
import type { MealPlanDay as MealPlanDayType } from '@heirloom/api';
import { MealPlanMealSlot } from './MealPlanMealSlot';

interface Props {
  day: MealPlanDayType;
}

export function MealPlanDay({ day }: Props) {
  return (
    <Card data-testid="meal-plan-day" data-day-of-week={day.dayOfWeek} className="gap-2 px-4 py-3">
      <h2 className="font-semibold text-foreground capitalize">{day.dayOfWeek}</h2>
      <MealPlanMealSlot dayId={day.id} mealType="lunch" meals={day.lunch} />
      <MealPlanMealSlot dayId={day.id} mealType="dinner" meals={day.dinner} />
    </Card>
  );
}
