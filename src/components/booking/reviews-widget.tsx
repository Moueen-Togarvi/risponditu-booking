"use client";

import { useEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { StarRating } from "./star-rating";
import { useToast } from "@/hooks/use-toast";
import { Quote, MessageSquarePlus, TrendingUp, Loader2 } from "lucide-react";
import type { ShopPublic, ReviewSummary, ReviewPublic } from "@/lib/types";

interface ReviewsWidgetProps {
  shop: ShopPublic;
  /** Called when the user wants to open the full reviews view */
  onSeeAll: () => void;
}

/**
 * Compact reviews card for the landing page: aggregate rating, distribution
 * bar, 3 most-recent reviews, and a "leave a review" CTA.
 */
export function ReviewsWidget({ shop, onSeeAll }: ReviewsWidgetProps) {
  const [summary, setSummary] = useState<ReviewSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const r = await fetch(`/api/shops/${encodeURIComponent(shop.slug)}/reviews`);
      if (!r.ok) throw new Error("Error");
      setSummary((await r.json()) as ReviewSummary);
    } catch {
      setSummary(null);
    } finally {
      setLoading(false);
    }
  };

  // Fetch on mount; setState happens inside async fn (not synchronously in effect).
  const loadRef = useRef(load);
  loadRef.current = load;
  useEffect(() => {
    void loadRef.current().catch(() => void 0);
  }, [shop.slug]);

  const top3 = summary?.recent.slice(0, 3) ?? [];

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <span
                className="grid h-7 w-7 place-items-center rounded-lg"
                style={{
                  background: "var(--brand-primary)",
                  color: "var(--brand-primary-contrast)",
                }}
              >
                <Quote className="h-3.5 w-3.5" />
              </span>
              Reviews dei clienti
            </CardTitle>
            <CardDescription className="mt-1">
              What people say about {shop.businessName}
            </CardDescription>
          </div>
          {summary && summary.count > 0 && (
            <Badge variant="outline" className="gap-1">
              <TrendingUp className="h-3 w-3 text-emerald-500" />
              {summary.count} reviews
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {loading && (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-20" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-2 w-full" />
                <Skeleton className="h-2 w-4/5" />
                <Skeleton className="h-2 w-3/5" />
              </div>
            </div>
            <Skeleton className="h-16 w-full" />
          </div>
        )}

        {!loading && summary && summary.count === 0 && (
          <div className="text-center py-8">
            <MessageSquarePlus className="h-10 w-10 mx-auto mb-2 text-muted-foreground/40" />
            <p className="text-sm font-medium">No reviews yet</p>
            <p className="text-xs text-muted-foreground mt-1 mb-3">
              Be the first to share your experience!
            </p>
            <Button size="sm" variant="outline" onClick={onSeeAll} className="gap-1.5">
              <MessageSquarePlus className="h-3.5 w-3.5" /> Leave a review
            </Button>
          </div>
        )}

        {!loading && summary && summary.count > 0 && (
          <div className="space-y-4">
            {/* Aggregate */}
            <div className="flex items-center gap-4">
              <div className="text-center shrink-0">
                <p
                  className="text-3xl font-bold tabular-nums"
                  style={{ color: "var(--brand-primary)" }}
                >
                  {summary.average.toFixed(1)}
                </p>
                <StarRating value={summary.average} size={14} />
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {summary.count} reviews
                </p>
              </div>
              <div className="flex-1 space-y-1">
                {[5, 4, 3, 2, 1].map((star) => {
                  const c = summary.distribution[star as 5 | 4 | 3 | 2 | 1] ?? 0;
                  const pct = summary.count > 0 ? (c / summary.count) * 100 : 0;
                  return (
                    <div key={star} className="flex items-center gap-2 text-xs">
                      <span className="w-3 text-muted-foreground tabular-nums">{star}</span>
                      <div className="h-1.5 flex-1 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-amber-400 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-6 text-right text-muted-foreground tabular-nums">
                        {c}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Recent reviews */}
            <div className="space-y-2">
              {top3.map((r) => (
                <ReviewCard key={r.id} review={r} compact />
              ))}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <Button variant="outline" size="sm" onClick={onSeeAll} className="flex-1">
                Vedi tutte le reviews
              </Button>
              <Button
                size="sm"
                onClick={onSeeAll}
                className="gap-1.5"
                style={{
                  background: "var(--brand-primary)",
                  color: "var(--brand-primary-contrast)",
                }}
              >
                <MessageSquarePlus className="h-3.5 w-3.5" /> Review us
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/** A single review bubble. */
export function ReviewCard({
  review,
  compact = false,
}: {
  review: ReviewPublic;
  compact?: boolean;
}) {
  const initials = review.customerName
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <div
      className={[
        "rounded-xl border bg-card p-3",
        compact ? "" : "p-4",
      ].join(" ")}
    >
      <div className="flex items-start gap-2.5">
        <div
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[11px] font-semibold"
          style={{
            background: "var(--brand-primary-soft)",
            color: "var(--brand-primary)",
          }}
        >
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium truncate">{review.customerName}</p>
            <StarRating value={review.rating} size={12} />
          </div>
          {review.serviceName && (
            <p className="text-[11px] text-muted-foreground truncate mt-0.5">
              {review.serviceName}
            </p>
          )}
          {review.comment && (
            <p
              className={[
                "text-sm text-foreground/80 mt-1.5",
                compact ? "line-clamp-2" : "",
              ].join(" ")}
            >
              “{review.comment}”
            </p>
          )}
          <p className="text-[10px] text-muted-foreground mt-1">
            {new Date(review.createdAt).toLocaleDateString("en-US", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </p>
        </div>
      </div>
    </div>
  );
}

/** Inline loading spinner used by the submit form. */
export function SubmitSpinner({ submitting }: { submitting: boolean }) {
  if (!submitting) return null;
  return <Loader2 className="h-4 w-4 animate-spin" />;
}
