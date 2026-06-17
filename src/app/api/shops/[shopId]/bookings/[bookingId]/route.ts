import { NextResponse } from "next/server";
import {
  getShopBySlug,
  getBooking,
  cancelBooking,
  rescheduleBooking,
  logNotification,
} from "@/lib/db_service";

export const dynamic = "force-dynamic";

/**
 * GET    /api/shops/[shopId]/bookings/[bookingId]
 * PATCH  /api/shops/[shopId]/bookings/[bookingId]   { action: "cancel" | "reschedule", date?: ISO }
 *
 * These mutations mirror what the Meta WhatsApp webhook triggers when a
 * customer taps a quick-reply button (see /api/webhooks/whatsapp).
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ shopId: string; bookingId: string }> },
) {
  const { shopId, bookingId } = await params;
  const shop = await getShopBySlug(shopId);
  if (!shop) return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  const booking = await getBooking(shop.id, bookingId);
  if (!booking) return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  return NextResponse.json({ booking });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ shopId: string; bookingId: string }> },
) {
  const { shopId, bookingId } = await params;
  const shop = await getShopBySlug(shopId);
  if (!shop) return NextResponse.json({ error: "Shop not found" }, { status: 404 });

  let body: { action: "cancel" | "reschedule"; date?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  const existing = await getBooking(shop.id, bookingId);
  if (!existing) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  if (body.action === "cancel") {
    const updated = await cancelBooking(shop.id, bookingId);
    await logNotification(shop.id, {
      type: "b2c_cancellation",
      channel: "whatsapp",
      recipient: existing.customerPhone,
      body: `Hi ${existing.customerName}, your booking for "${existing.serviceName}" on ${new Date(existing.date).toLocaleString("en-US", { timeZone: "Europe/Rome" })} has been cancelled. See you soon at ${shop.businessName}!`,
      template: "booking_cancellation_v1",
    });
    return NextResponse.json({ booking: updated });
  }

  if (body.action === "reschedule") {
    if (!body.date) {
      return NextResponse.json({ error: "date is required for reschedule" }, { status: 400 });
    }
    let updated;
    try {
      updated = await rescheduleBooking(shop.id, bookingId, new Date(body.date));
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Reschedule failed" },
        { status: 409 },
      );
    }
    await logNotification(shop.id, {
      type: "b2c_rescheduled",
      channel: "whatsapp",
      recipient: existing.customerPhone,
      body: `Hi ${existing.customerName}, your booking has been rescheduled to ${new Date(body.date).toLocaleString("en-US", { timeZone: "Europe/Rome" })}. See you at ${shop.businessName}!`,
      template: "booking_rescheduled_v1",
    });
    return NextResponse.json({ booking: updated });
  }

  return NextResponse.json({ error: "unknown action" }, { status: 400 });
}
