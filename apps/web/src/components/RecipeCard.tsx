import { Badge } from '#/components/ui/badge';
import { Card } from '#/components/ui/card';
import type { RecipeSummary } from '@heirloom/api';
import { Link } from '@tanstack/react-router';
import { ChevronRight } from 'lucide-react';

export default function RecipeCard({ recipe }: { recipe: RecipeSummary }) {
  return (
    <Link
      to="/recipes/$id"
      params={{ id: String(recipe.id) }}
      className="block h-full"
      data-testid="recipe-card"
    >
      <Card className="h-full flex-row items-center gap-3 px-4 py-3 transition-colors hover:bg-accent">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <h2 className="font-semibold text-foreground">{recipe.name}</h2>
          {recipe.cuisine && <Badge variant="secondary">{recipe.cuisine}</Badge>}
        </div>
        <ChevronRight size={18} className="shrink-0 text-muted-foreground" />
      </Card>
    </Link>
  );
}
