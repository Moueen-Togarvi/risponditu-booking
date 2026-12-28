/**
 * src/lib/availability.ts
 * ------------------------------------------------------------------
 * Availability engine for the booking flow.
 *
 * Responsibilities (Task 2 — Asynchronous Calendar):
 *   1. generateSlotsForDate  — produce candidate time slots for a given day
 *      using the shop's weekly business hours + slot duration.
 *   2. isDayFullyBooked      — decide whether a whole day should be marked
 *      (sold out) so the calendar can disable it.
 *   3. availabilityForRange  — batch isDayFullyBooked for a month so the
 *      calendar grid can render disabled days in one Fetch call.
 *
 * Slot rendering stays instant & non-blocking: even when a whole day is
 * sold out, navigation across weeks/months is never blocked.
 */

import { db } from "@/lib/db";
import type { BusinessHour, Shop } from "@prisma/client";

export interface TimeSlot {
  /** ISO string of the slot start, in Europe/Rome local time semantics. */
  iso: string;
  /** "HH:mm" local label shown in the UI. */
  label: string;
  available: boolean;
  /** Reason the slot is unavailable, for tooltip/aria. */
  reason?: string;
}

const ROME_TZ = "Europe/Rome";

/** Convert a local {y, m, d, h, min} into a UTC Date (approx, DST-naive). */
export function localToUtc(
  year: number,
  monthIndex: number,
  day: number,
  hours: number,
  minutes: number,
): Date {
  // We store appointments as if they were wall-clock Europe/Rome times,
  // expressed as UTC. This keeps the slot labels stable across DST edges
  // for a demo app. Production would use a proper tz library.
  return new Date(
    Date.UTC(year, monthIndex, day, hours, minutes, 0, 0),
  );
}

export function parseHM(hm: string): { h: number; m: number } {
  const [h, m] = hm.split(":").map((n) => parseInt(n, 10));
  return { h: h || 0, m: m || 0 };
}

/**
 * The current moment in the same form as stored bookings: the salon's
 * wall-clock time expressed as UTC.
 */
export function wallClockNow(timeZone: string = ROME_TZ): Date {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(new Date())
      .map((p) => [p.type, Number(p.value)]),
  );
  return new Date(
    Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second),
  );
}

/** Returns the BusinessHour for a given JS Date (in Rome wall-clock). */
export function businessHourForDate(
  hours: BusinessHour[],
  date: Date,
): BusinessHour | null {
  // date.getUTCDay() because we treat the stored date as wall-clock UTC.
  const dow = date.getUTCDay();
  const match = hours.find((h) => h.dayOfWeek === dow);
  if (!match || match.isClosed) return null;
  return match;
}

/**
 * Generate candidate slots for a specific calendar day.
 * `nowUtc` is the reference "now" used to hide past slots today.
 */
export function generateSlotsForDate(opts: {
  shop: Pick<Shop, "slotDurationMinutes" | "timezone">;
  businessHours: BusinessHour[];
  year: number;
  /** 0-indexed month */
  monthIndex: number;
  day: number;
  bookings: { date: Date; durationMinutes: number; operatorId: string | null }[];
  operatorId?: string | null;
  serviceDurationMinutes: number;
  nowUtc?: Date;
}): TimeSlot[] {
  const {
    shop,
    businessHours,
    year,
    monthIndex,
    day,
    bookings,
    serviceDurationMinutes,
    nowUtc = wallClockNow(opts.shop.timezone),
  } = opts;

  const candidate = localToUtc(year, monthIndex, day, 0, 0);
  const bh = businessHourForDate(businessHours, candidate);
  if (!bh) return [];

  const { h: openH, m: openM } = parseHM(bh.openTime);
  const { h: closeH, m: closeM } = parseHM(bh.closeTime);

  const dayStart = localToUtc(year, monthIndex, day, openH, openM);
  const dayEnd = localToUtc(year, monthIndex, day, closeH, closeM);

  const step = Math.max(5, shop.slotDurationMinutes);
  const slots: TimeSlot[] = [];

  for (
    let cursor = new Date(dayStart);
    cursor.getTime() + serviceDurationMinutes * 60_000 <= dayEnd.getTime();
    cursor = new Date(cursor.getTime() + step * 60_000)
  ) {
    const slotStart = new Date(cursor);
    const slotEnd = new Date(slotStart.getTime() + serviceDurationMinutes * 60_000);

    const label = `${pad(slotStart.getUTCHours())}:${pad(slotStart.getUTCMinutes())}`;

    if (slotStart.getTime() < nowUtc.getTime()) {
      slots.push({
        iso: slotStart.toISOString(),
        label,
        available: false,
        reason: "Past",
      });
      continue;
    }

    // A slot is taken if any existing booking (for the same operator, or any
    // operator when shop.showOperator=false / operator unassigned) overlaps.
    const overlap = bookings.some((b) => {
      if (opts.operatorId && b.operatorId && b.operatorId !== opts.operatorId) {
        return false;
      }
      const bStart = b.date.getTime();
      const bEnd = bStart + b.durationMinutes * 60_000;
      return slotStart.getTime() < bEnd && slotEnd.getTime() > bStart;
    });

    slots.push({
      iso: slotStart.toISOString(),
      label,
      available: !overlap,
      reason: overlap ? "Booked" : undefined,
    });
  }

  return slots;
}

function pad(n: number): string {
  return n.toString().padStart(2, "0");
}

/**
 * Decide if an entire day is (sold out) — every generatable slot is
 * either taken or in the past.
 */
export function isDayFullyBooked(opts: {
  shop: Pick<Shop, "slotDurationMinutes" | "timezone">;
  businessHours: BusinessHour[];
  year: number;
  monthIndex: number;
  day: number;
  bookings: { date: Date; durationMinutes: number; operatorId: string | null }[];
  serviceDurationMinutes: number;
  nowUtc?: Date;
}): boolean {
  const slots = generateSlotsForDate(opts);
  if (slots.length === 0) return true; // closed day => treated as "no availability"
  return slots.every((s) => !s.available);
}

/**
 * Batch availability for a whole month — returns the set of UTC day-of-month
 * numbers that are fully booked (or closed), so the calendar grid can
 * disable them without blocking navigation.
 */
export async function availabilityForRange(opts: {
  shopId: string;
  year: number;
  monthIndex: number;
  serviceDurationMinutes: number;
}): Promise<{
  fullyBookedDays: number[]; // day-of-month numbers (UTC) that are sold out / closed
  tier: "primary_db";
}> {
  const { shopId, year, monthIndex, serviceDurationMinutes } = opts;
  const shop = await db.shop.findUnique({
    where: { id: shopId },
    include: { businessHours: true },
  });
  if (!shop) return { fullyBookedDays: [], tier: "primary_db" };

  const monthStart = localToUtc(year, monthIndex, 1, 0, 0);
  const monthEnd = localToUtc(year, monthIndex + 1, 1, 0, 0);

  const bookings = await db.booking.findMany({
    where: {
      shopId,
      date: { gte: monthStart, lt: monthEnd },
      status: { in: ["confirmed", "rescheduled"] },
    },
    select: { date: true, durationMinutes: true, operatorId: true },
  });

  const daysInMonth = new Date(
    Date.UTC(year, monthIndex + 1, 0),
  ).getUTCDate();
  const nowUtc = wallClockNow(shop.timezone);
  const fullyBookedDays: number[] = [];

  for (let day = 1; day <= daysInMonth; day++) {
    const dayBookings = bookings.filter(
      (b) => b.date.getUTCFullYear() === year && b.date.getUTCMonth() === monthIndex && b.date.getUTCDate() === day,
    );
    const soldOut = isDayFullyBooked({
      shop,
      businessHours: shop.businessHours,
      year,
      monthIndex,
      day,
      bookings: dayBookings,
      serviceDurationMinutes,
      nowUtc,
    });
    if (soldOut) fullyBookedDays.push(day);
  }

  return { fullyBookedDays, tier: "primary_db" };
}

/** Tooltip text shown when a day is fully booked. */
export const SOLD_OUT_MESSAGE =
  "No availability — we're fully booked";

export { ROME_TZ };
