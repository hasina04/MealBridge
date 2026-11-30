import { Star } from 'lucide-react';

interface StarRatingProps {
  value: number;
  onChange?: (val: number) => void;
  size?: 'sm' | 'md';
  label?: string;
}

export function StarRating({ value, onChange, size = 'md', label }: StarRatingProps) {
  const iconClass = size === 'sm' ? 'w-3.5 h-3.5' : 'w-5 h-5';

  return (
    <div className="inline-flex items-center gap-1" aria-label={label || `${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(value);
        if (!onChange) {
          return (
            <Star
              key={star}
              className={`${iconClass} ${
                filled ? 'fill-[#E98A51] text-[#E98A51]' : 'text-[#252820]/20'
              }`}
            />
          );
        }
        return (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
            className="p-0.5 rounded focus-visible:outline-2 focus-visible:outline-[#173D30]"
          >
            <Star
              className={`${iconClass} transition-colors ${
                filled
                  ? 'fill-[#E98A51] text-[#E98A51]'
                  : 'text-[#252820]/25 hover:text-[#E98A51]'
              }`}
            />
          </button>
        );
      })}
    </div>
  );
}
