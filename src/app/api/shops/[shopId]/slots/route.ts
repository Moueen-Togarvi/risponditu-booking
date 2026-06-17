import { NextResponse } from "next/server";
import { getShopBySlug, listServices } from "@/lib/db_service";
import {
  generateSlotsForDate,
  localToUtc,
} from "@/lib/availability";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * GET /api/shops/[shopId]/slots?date=YYYY-MM-DD&serviceId=...&operatorId=...
 *
 * Instant slot rendering (Task 2, Step 3) — called via Fetch the moment a
 * user clicks an available date. Never reloads the whole page.
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ shopId: string }> },
) {
  const { shopId } = await params;
  const url = new URL(req.url);
  const dateStr = url.searchParams.get("date");
  const serviceId = url.searchParams.get("serviceId");
  const operatorId = url.searchParams.get("operatorId");

  if (!dateStr) {
    return NextResponse.json({ error: "date is required (YYYY-MM-DD)" }, { status: 400 });
  }
  const [yStr, mStr, dStr] = dateStr.split("-");
  const year = parseInt(yStr, 10);
  const monthIndex = parseInt(mStr, 10) - 1;
  const day = parseInt(dStr, 10);
  if ([year, monthIndex, day].some((n) => Number.isNaN(n))) {
    return NextResponse.json({ error: "invalid date" }, { status: 400 });
  }

  const shop = await getShopBySlug(shopId);
  if (!shop) {
    return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  }

  const services = await listServices(shop.id);
  const svc = services.find((s) => s.id === serviceId);
  if (!svc) {
    return NextResponse.json({ error: "Service not found" }, { status: 404 });
  }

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

  const shopRow = await db.shop.findUnique({
    where: { id: shop.id },
    include: { businessHours: true },
  });
  if (!shopRow) {
    return NextResponse.json({ error: "Shop row missing" }, { status: 500 });
  }

  const slots = generateSlotsForDate({
    shop: shopRow,
    businessHours: shopRow.businessHours,
    year,
    monthIndex,
    day,
    bookings,
    operatorId: operatorId ?? null,
    serviceDurationMinutes: svc.durationMinutes,
  });

  return NextResponse.json({
    date: dateStr,
    serviceId: svc.id,
    serviceName: svc.name,
    slots,
  });
}
