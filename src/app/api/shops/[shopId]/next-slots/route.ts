import { NextResponse } from "next/server";
import { getShopBySlug, listServices } from "@/lib/db_service";
import {
  generateSlotsForDate,
  localToUtc, wallClockNow } from "@/lib/availability";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * GET /api/shops/[shopId]/next-slots?serviceId=...&limit=3
 *
 * Returns the next N available slots across the upcoming 7 days for the
 * landing page's "Prossimi slot disponibili" widget. Used to give the
 * customer a frictionless one-tap path into the booking flow.
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ shopId: string }> },
) {
  const { shopId } = await params;
  const url = new URL(req.url);
  const serviceId = url.searchParams.get("serviceId");
  const limit = Math.min(
    10,
    Math.max(1, parseInt(url.searchParams.get("limit") ?? "3", 10)),
  );

  const shop = await getShopBySlug(shopId);
  if (!shop) {
    return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  }

  const services = await listServices(shop.id);
  // Pick the shortest service for the widget so we maximise availability.
  const svc = serviceId
    ? services.find((s) => s.id === serviceId)
    : [...services].sort((a, b) => a.durationMinutes - b.durationMinutes)[0];
  if (!svc) {
    return NextResponse.json({ slots: [] });
  }

  const shopRow = await db.shop.findUnique({
    where: { id: shop.id },
    include: { businessHours: true },
  });
  if (!shopRow) {
    return NextResponse.json({ slots: [] });
  }

  const now = wallClockNow(shopRow.timezone);
  const collected: { iso: string; label: string; dateLabel: string; serviceName: string }[] = [];

  for (let offset = 0; offset < 7 && collected.length < limit; offset++) {
    const d = new Date(now.getTime() + offset * 24 * 60 * 60_000);
    const year = d.getUTCFullYear();
    const monthIndex = d.getUTCMonth();
    const day = d.getUTCDate();

    const dayStart = localToUtc(year, monthIndex, day, 0, 0);
    const dayEnd = localToUtc(year, monthIndex, day + 1, 0, 0);
    const bookings = await db.booking.findMany({
      where: {
        shopId: shop.id,
        date: { gte: dayStart, lt: dayEnd },
        status: { in: ["confirmed", "rescheduled"] },
      },
      select: { date: true, durationMinutes: true, operatorId: true },
    });

    const slots = generateSlotsForDate({
      shop: shopRow,
      businessHours: shopRow.businessHours,
      year,
      monthIndex,
      day,
      bookings,
      serviceDurationMinutes: svc.durationMinutes,
      nowUtc: now,
    });

    for (const s of slots) {
      if (collected.length >= limit) break;
      if (!s.available) continue;
      collected.push({
        iso: s.iso,
        label: s.label,
        dateLabel: new Date(s.iso).toLocaleDateString("en-US", {
          weekday: "short",
          day: "2-digit",
          month: "short",
          timeZone: "UTC",
        }),
        serviceName: svc.name,
      });
    }
  }

  return NextResponse.json({
    serviceId: svc.id,
    serviceName: svc.name,
    slots: collected,
  });
}
