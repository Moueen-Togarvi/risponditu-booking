import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/owner-auth";
import { getShopBySlug, listServices } from "@/lib/db_service";
import { db } from "@/lib/db";
import { wallClockNow } from "@/lib/availability";

export const dynamic = "force-dynamic";

/**
 * GET /api/shops/[shopId]/dashboard
 *
 * Owner-dashboard aggregate stats:
 *   - today's bookings (count + list)
 *   - this week's booking count
 *   - this week's projected revenue (confirmed only)
 *   - status breakdown (confirmed / cancelled / rescheduled / completed)
 *   - top services by booking count (last 30 days)
 *   - recent notifications (last 10)
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ shopId: string }> },
) {
  const denied = await requireOwner();
  if (denied) return denied;

  const { shopId } = await params;
  const shop = await getShopBySlug(shopId);
  if (!shop) {
    return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  }

  const now = wallClockNow(shop.timezone);
  const todayStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0),
  );
  const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60_000);
  const weekStart = new Date(todayStart.getTime() - 6 * 24 * 60 * 60_000);
  const monthStart = new Date(todayStart.getTime() - 29 * 24 * 60 * 60_000);

  const [
    todayBookings,
    weekBookings,
    monthBookings,
    statusCounts,
    recentNotifications,
  ] = await Promise.all([
    db.booking.findMany({
      where: {
        shopId: shop.id,
        date: { gte: todayStart, lt: todayEnd },
        status: { in: ["confirmed", "rescheduled"] },
      },
      include: { service: true, operator: true },
      orderBy: { date: "asc" },
    }),
    db.booking.findMany({
      where: {
        shopId: shop.id,
        date: { gte: weekStart, lt: todayEnd },
        status: { in: ["confirmed", "rescheduled"] },
      },
      select: { priceCents: true, status: true },
    }),
    db.booking.findMany({
      where: {
        shopId: shop.id,
        date: { gte: monthStart },
      },
      include: { service: true },
    }),
    db.booking.groupBy({
      by: ["status"],
      where: { shopId: shop.id, date: { gte: monthStart } },
      _count: true,
    }),
    db.notification.findMany({
      where: { shopId: shop.id },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  const weekRevenue = weekBookings.reduce((sum, b) => sum + b.priceCents, 0);
  const todayRevenue = todayBookings.reduce((sum, b) => sum + b.priceCents, 0);

  // Top services by count
  const serviceCounts = new Map<string, { name: string; count: number; revenue: number }>();
  for (const b of monthBookings) {
    const entry = serviceCounts.get(b.serviceId) ?? {
      name: b.service.name,
      count: 0,
      revenue: 0,
    };
    entry.count += 1;
    if (b.status === "confirmed" || b.status === "rescheduled") {
      entry.revenue += b.priceCents;
    }
    serviceCounts.set(b.serviceId, entry);
  }
  const topServices = [...serviceCounts.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  return NextResponse.json({
    shop: { businessName: shop.businessName, city: shop.city, slug: shop.slug },
    stats: {
      todayCount: todayBookings.length,
      todayRevenue,
      weekCount: weekBookings.length,
      weekRevenue,
      monthCount: new Set(monthBookings.map((b) => b.customerPhone)).size,
    },
    statusCounts: statusCounts.map((s) => ({ status: s.status, count: s._count })),
    todayBookings: todayBookings.map((b) => ({
      id: b.id,
      serviceName: b.service.name,
      customerName: b.customerName,
      customerPhone: b.customerPhone,
      operatorName: b.operator?.name ?? null,
      date: b.date.toISOString(),
      durationMinutes: b.durationMinutes,
      priceCents: b.priceCents,
      status: b.status,
    })),
    topServices,
    recentNotifications: recentNotifications.map((n) => ({
      type: n.type,
      channel: n.channel,
      recipient: n.recipient,
      createdAt: n.createdAt.toISOString(),
      payload: n.payload,
    })),
  });
}
