"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ChevronLeft, ChevronRight, CalendarX2 } from "lucide-react";
import { SOLD_OUT_MESSAGE } from "@/lib/availability";

interface AvailabilityCalendarProps {
  shopSlug: string;
  serviceId: string | null;
  onPickDate: (dateISO: string, dateLabel: string) => void;
  selectedDate: string | null;
}

const MONTHS_IT = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const DOW_IT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Builds a 6×7 grid of days for a given month, Monday-first. */
function buildMonthGrid(year: number, monthIndex: number): (Date | null)[] {
  const first = new Date(Date.UTC(year, monthIndex, 1));
  // getUTCDay: 0=Sun..6=Sat → convert to Monday-first index
  const firstDow = (first.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const cells: (Date | null)[] = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(new Date(Date.UTC(year, monthIndex, d)));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  while (cells.length < 42) cells.push(null);
  return cells;
}

export function AvailabilityCalendar({
  shopSlug,
  serviceId,
  onPickDate,
  selectedDate,
}: AvailabilityCalendarProps) {
  const today = useMemo(() => new Date(), []);
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
  });
  const [fullyBooked, setFullyBooked] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Prevent navigating before the current month.
  const canGoBack =
    cursor.year > today.getUTCFullYear() ||
    (cursor.year === today.getUTCFullYear() && cursor.month > today.getUTCMonth());

  const fetchAvailability = useCallback(async () => {
    if (!serviceId) {
      setFullyBooked(new Set());
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const url =
        `/api/shops/${encodeURIComponent(shopSlug)}/availability` +
        `?year=${cursor.year}&month=${cursor.month}&serviceId=${encodeURIComponent(serviceId)}`;
      const r = await fetch(url);
      if (!r.ok) throw new Error("Failed to load availability");
      const j = (await r.json()) as { fullyBookedDays: number[] };
      setFullyBooked(new Set(j.fullyBookedDays));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
      setFullyBooked(new Set());
    } finally {
      setLoading(false);
    }
  }, [shopSlug, serviceId, cursor.year, cursor.month]);

  useEffect(() => {
    void fetchAvailability();
  }, [fetchAvailability]);

  const cells = useMemo(
    () => buildMonthGrid(cursor.year, cursor.month),
    [cursor.year, cursor.month],
  );

  const goPrev = () => {
    if (!canGoBack) return;
    setCursor((c) =>
      c.month === 0
        ? { year: c.year - 1, month: 11 }
        : { year: c.year, month: c.month - 1 },
    );
  };
  const goNext = () => {
    setCursor((c) =>
      c.month === 11
        ? { year: c.year + 1, month: 0 }
        : { year: c.year, month: c.month + 1 },
    );
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="text-sm font-semibold">
            {MONTHS_IT[cursor.month]} {cursor.year}
          </p>
          <p className="text-xs text-muted-foreground">
            Select an available day
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={goPrev}
            disabled={!canGoBack}
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={goNext}
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Weekday header */}
      <div className="grid grid-cols-7 gap-1 mb-1">
        {DOW_IT.map((d) => (
          <div
            key={d}
            className="text-center text-[11px] font-medium text-muted-foreground py-1"
          >
            {d}
          </div>
        ))}
      </div>

      {/* Grid */}
      <TooltipProvider delayDuration={120}>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((date, i) => {
            if (!date) return <div key={i} className="aspect-square" />;
            const day = date.getUTCDate();
            const isPast = date.getTime() < Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
            const isSoldOut = fullyBooked.has(day);
            const iso = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            const isSelected = selectedDate === iso;
            const disabled = isPast || isSoldOut || !serviceId;

            const label = date.toLocaleDateString("en-US", {
              weekday: "long",
              day: "numeric",
              month: "long",
              timeZone: "UTC",
            });

            const cell = (
              <button
                type="button"
                disabled={disabled}
                aria-label={label}
                onClick={() => {
                  if (!disabled) onPickDate(iso, label);
                }}
                className={[
                  "relative aspect-square rounded-lg text-sm font-medium transition-all",
                  "flex items-center justify-center",
                  isSelected
                    ? "bg-[var(--brand-primary)] text-[var(--brand-primary-contrast)] shadow-sm ring-2 ring-[var(--brand-primary)] ring-offset-1"
                    : disabled
                      ? "text-muted-foreground/40 cursor-not-allowed bg-muted/40 line-through decoration-muted-foreground/30"
                      : "hover:bg-[var(--brand-primary-soft)] hover:text-[var(--brand-primary)] border border-transparent hover:border-[var(--brand-ring)]",
                ].join(" ")}
              >
                {day}
                {isSoldOut && !isSelected && (
                  <span className="absolute bottom-1 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full bg-muted-foreground/40" />
                )}
              </button>
            );

            if (isSoldOut && !isPast) {
              return (
                <Tooltip key={i}>
                  <TooltipTrigger asChild>{cell}</TooltipTrigger>
                  <TooltipContent
                    side="top"
                    className="max-w-[220px] text-center bg-stone-900 text-white border-stone-700"
                  >
                    <p className="flex items-center gap-1.5 font-medium">
                      <CalendarX2 className="h-3.5 w-3.5" />
                      Fully booked
                    </p>
                    <p className="text-xs text-stone-300 mt-0.5">{SOLD_OUT_MESSAGE}</p>
                  </TooltipContent>
                </Tooltip>
              );
            }
            return <div key={i}>{cell}</div>;
          })}
        </div>
      </TooltipProvider>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--brand-primary)]" /> Selected
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/40" /> Fully booked
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full border border-muted-foreground/30" /> Available
        </span>
      </div>

      {loading && (
        <div className="mt-3 space-y-1.5">
          <Skeleton className="h-3 w-2/3" />
          <p className="text-xs text-muted-foreground">
            Calculating monthly availability…
          </p>
        </div>
      )}
      {error && (
        <p className="mt-3 text-xs text-destructive">{error}</p>
      )}
      {!serviceId && (
        <p className="mt-3 text-xs text-muted-foreground">
          Select a service first to see the calendar.
        </p>
      )}
    </div>
  );
}
