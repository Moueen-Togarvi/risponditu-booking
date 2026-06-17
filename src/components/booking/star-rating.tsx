"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarRatingProps {
  /** 0..5, can be fractional for averages */
  value: number;
  /** size in px */
  size?: number;
  /** show a numeric label next to the stars */
  showValue?: boolean;
  className?: string;
  /** allow click interactions (sets rating 1..5) */
  interactive?: boolean;
  onChange?: (rating: number) => void;
}

/**
 * Accessible star rating. Supports fractional fill for averages and
 * interactive mode for review submission.
 */
export function StarRating({
  value,
  size = 16,
  showValue = false,
  className,
  interactive = false,
  onChange,
}: StarRatingProps) {
  const stars = [1, 2, 3, 4, 5];
  return (
    <div className={cn("inline-flex items-center gap-1", className)}>
      <div
        className="inline-flex items-center"
        role={interactive ? "radiogroup" : "img"}
        aria-label={`Valutazione: ${value} su 5`}
      >
        {stars.map((n) => {
          const filled = value >= n;
          const half = !filled && value >= n - 0.5;
          return (
            <button
              key={n}
              type="button"
              disabled={!interactive}
              onClick={() => interactive && onChange?.(n)}
              className={cn(
                "relative",
                interactive ? "cursor-pointer hover:scale-110" : "cursor-default",
                "transition-transform",
              )}
              style={{ width: size, height: size }}
              aria-label={interactive ? `${n} stelle` : undefined}
            >
              <Star
                style={{ width: size, height: size }}
                className={cn(
                  filled || half
                    ? "fill-amber-400 text-amber-400"
                    : "fill-transparent text-muted-foreground/40",
                )}
              />
              {half && (
                <span
                  className="absolute inset-0 overflow-hidden"
                  style={{ width: size / 2 }}
                >
                  <Star
                    style={{ width: size, height: size }}
                    className="fill-amber-400 text-amber-400"
                  />
                </span>
              )}
            </button>
          );
        })}
      </div>
      {showValue && (
        <span className="text-sm font-semibold tabular-nums text-foreground">
          {value.toFixed(1)}
        </span>
      )}
    </div>
  );
}
