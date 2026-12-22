import { Star } from 'lucide-react';

export function FavoriteStar() {
  return (
    <Star
      size={16}
      role="img"
      aria-label="Favorite"
      data-testid="favorite-star"
      className="shrink-0 fill-current text-primary"
    />
  );
}
