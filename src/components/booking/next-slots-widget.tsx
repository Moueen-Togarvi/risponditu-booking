"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Zap, Clock, CalendarClock, ArrowRight } from "lucide-react";
import type { ShopPublic, PreselectSlot } from "@/lib/types";

interface NextSlot {
  iso: string;
  label: string;
  dateLabel: string;
  serviceName: string;
}

interface NextSlotsResponse {
  serviceId: string;
  serviceName: string;
  slots: NextSlot[];
}

/**
 * "Next available slots" widget — shows the next 3 available slots
 * in the upcoming 7 days so the customer can jump straight into booking.
 */
export function NextSlotsWidget({
  shop,
  onPickSlot,
}: {
  shop: ShopPublic;
  onPickSlot: (p: PreselectSlot) => void;
}) {
  const [data, setData] = useState<NextSlotsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch(
      `/api/shops/${encodeURIComponent(shop.slug)}/next-slots?limit=3`,
    )
      .then(async (r) => (r.ok ? r.json() : null))
      .then((j: NextSlotsResponse | null) => {
        if (!cancelled && j) setData(j);
      })
      .catch(() => void 0)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [shop.slug]);

  return (
    <Card className="overflow-hidden border-[var(--brand-ring)]/40 bg-gradient-to-br from-[var(--brand-primary-softer)] to-card">
      <CardHeader className="pb-3">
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
                <Zap className="h-3.5 w-3.5" />
              </span>
              Next available slots
            </CardTitle>
            <CardDescription className="mt-1">
              Book in un tap — i primi 3 liberi nei prossimi giorni
            </CardDescription>
          </div>
          <Badge
            variant="outline"
            className="hidden sm:inline-flex gap-1 border-[var(--brand-ring)]/50 text-[var(--brand-primary)]"
          >
            <Clock className="h-3 w-3" /> Live
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        {loading && (
          <div className="grid gap-2 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-20 rounded-xl" />
            ))}
          </div>
        )}
        {!loading && data && data.slots.length === 0 && (
          <div className="text-center py-6 text-sm text-muted-foreground">
            <CalendarClock className="h-8 w-8 mx-auto mb-1 opacity-40" />
            No slots available in the next 7 days.
          </div>
        )}
        {!loading && data && data.slots.length > 0 && (
          <div className="grid gap-2 sm:grid-cols-3">
            {data.slots.map((slot) => (
              <button
                key={slot.iso}
                type="button"
                onClick={() => onPickSlot({ serviceId: data!.serviceId, slotIso: slot.iso })}
                className="group text-left rounded-xl border bg-card p-3 hover:border-[var(--brand-primary)] hover:shadow-md transition-all"
              >
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground capitalize">
                  {slot.dateLabel}
                </p>
                <p className="text-xl font-bold text-[var(--brand-primary)] tabular-nums mt-0.5">
                  {slot.label}
                </p>
                <p className="text-xs text-muted-foreground truncate mt-1">
                  {slot.serviceName}
                </p>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[var(--brand-primary)] opacity-0 group-hover:opacity-100 transition-opacity">
                  Book <ArrowRight className="h-3 w-3" />
                </span>
              </button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
