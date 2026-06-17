import { NextResponse } from "next/server";
import { getShopBySlug, listServices } from "@/lib/db_service";
import { availabilityForRange } from "@/lib/availability";

export const dynamic = "force-dynamic";

/**
 * GET /api/shops/[shopId]/availability?year=YYYY&month=M&serviceId=...
 *
 * Returns the set of fully-booked (or closed) days for a whole month so
 * the calendar grid can render them disabled without blocking navigation.
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ shopId: string }> },
) {
  const { shopId } = await params;
  const url = new URL(req.url);
  const year = parseInt(url.searchParams.get("year") ?? "", 10);
  const month = parseInt(url.searchParams.get("month") ?? "0", 10); // 0-indexed
  const serviceId = url.searchParams.get("serviceId");

  if (!year || Number.isNaN(month)) {
    return NextResponse.json(
      { error: "year and month (0-indexed) are required" },
      { status: 400 },
    );
  }

  const shop = await getShopBySlug(shopId);
  if (!shop) {
    return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  }

  let duration = shop.slotDurationMinutes;
  if (serviceId) {
    const services = await listServices(shop.id);
    const svc = services.find((s) => s.id === serviceId);
    if (!svc) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 });
    }
    duration = svc.durationMinutes;
  }

  const { fullyBookedDays, tier } = await availabilityForRange({
    shopId: shop.id,
    year,
    monthIndex: month,
    serviceDurationMinutes: duration,
  });

  return NextResponse.json({
    year,
    month,
    fullyBookedDays,
    tier,
    soldOutMessage: "No availability — we're fully booked",
  });
}
