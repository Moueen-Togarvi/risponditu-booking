import { NextResponse } from "next/server";
import {
  getShopBySlug,
  listServices,
  findBookingsByPhone,
  createBooking,
  logNotification,
  formatPrice,
  type BookingPublic,
} from "@/lib/db_service";

export const dynamic = "force-dynamic";

/**
 * GET /api/shops/[shopId]/bookings?phone=...
 *   — "Manage My Bookings": list a customer's upcoming bookings by phone.
 *
 * POST /api/shops/[shopId]/bookings
 *   — Finalises a booking, then fires the B2B owner alert + B2C WhatsApp
 *     confirmation with quick-reply buttons (Reschedule / Cancel).
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ shopId: string }> },
) {
  const { shopId } = await params;
  const url = new URL(req.url);
  const phone = url.searchParams.get("phone") ?? "";
  if (!phone.trim()) {
    return NextResponse.json({ error: "phone is required" }, { status: 400 });
  }
  const shop = await getShopBySlug(shopId);
  if (!shop) {
    return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  }
  const bookings = await findBookingsByPhone(shop.id, phone);
  return NextResponse.json({ bookings });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ shopId: string }> },
) {
  const { shopId } = await params;
  const shop = await getShopBySlug(shopId);
  if (!shop) {
    return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  }

  let body: {
    serviceId: string;
    operatorId?: string | null;
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    date: string; // ISO
    notes?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  const tooLong = [body.customerName, body.customerPhone, body.customerEmail, body.notes].some(
    (value) => value != null && (typeof value !== "string" || value.length > 500),
  );
  if (tooLong) {
    return NextResponse.json({ error: "One of the fields is not valid" }, { status: 400 });
  }
  if (!body.serviceId || !body.customerName || !body.customerPhone || !body.date) {
    return NextResponse.json(
      { error: "serviceId, customerName, customerPhone, date are required" },
      { status: 400 },
    );
  }

  const services = await listServices(shop.id);
  const svc = services.find((s) => s.id === body.serviceId);
  if (!svc) {
    return NextResponse.json({ error: "Service not found" }, { status: 404 });
  }

  let booking: BookingPublic;
  try {
    booking = await createBooking({
      shopId: shop.id,
      serviceId: body.serviceId,
      operatorId: body.operatorId ?? null,
      customerName: body.customerName,
      customerPhone: body.customerPhone,
      customerEmail: body.customerEmail,
      date: new Date(body.date),
      notes: body.notes,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Booking failed" },
      { status: 409 },
    );
  }

  // ---------- Task 3: Bulletproof notifications ----------
  const when = new Date(booking.date);
  const dateLabel = when.toLocaleString("en-US", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });

  // B2B alert → salon owner (email + webhook channels)
  await logNotification(shop.id, {
    type: "b2b_alert",
    channel: "email",
    recipient: shop.ownerEmail,
    body: `New booking: ${booking.customerName} (${booking.customerPhone}) — ${svc.name} — ${dateLabel} — ${svc.priceFormatted}.`,
    template: "owner_booking_alert",
  });
  await logNotification(shop.id, {
    type: "b2b_alert",
    channel: "webhook",
    recipient: `https://hooks.risponditu.example/owner/${shop.id}`,
    body: JSON.stringify({
      event: "booking.created",
      shopId: shop.id,
      bookingId: booking.id,
      serviceName: svc.name,
      customerName: booking.customerName,
      customerPhone: booking.customerPhone,
      date: booking.date,
      priceCents: svc.priceCents,
    }),
  });

  // B2C WhatsApp confirmation with interactive quick-reply buttons
  const waBody =
    `Hi ${booking.customerName}! ✂️\n` +
    `Your booking at *${shop.businessName}* is confirmed:\n\n` +
    `• Service: ${svc.name}\n` +
    `• Stylist: ${booking.operatorName ?? "Any available"}\n` +
    `• When: ${dateLabel}\n` +
    `• Price: ${svc.priceFormatted}\n\n` +
    `We can't wait to see you! To change or cancel, use the buttons below.`;

  await logNotification(shop.id, {
    type: "b2c_confirmation",
    channel: "whatsapp",
    recipient: booking.customerPhone,
    body: waBody,
    template: "booking_confirmation_v1",
    buttons: [
      { id: `reschedule_${booking.id}`, title: "Reschedule" },
      { id: `cancel_${booking.id}`, title: "Cancel" },
    ],
  });

  return NextResponse.json(
    {
      booking,
      notifications: {
        b2bAlert: { sent: false, recipient: shop.ownerEmail },
        b2cWhatsapp: {
          sent: false,
          recipient: booking.customerPhone,
          buttons: ["Reschedule", "Cancel"],
        },
      },
      // Echo the WhatsApp payload so the UI can render a faithful preview.
      whatsappPreview: {
        to: booking.customerPhone,
        template: "booking_confirmation_v1",
        body: waBody,
        buttons: [
          { type: "reply", id: `reschedule_${booking.id}`, title: "Reschedule" },
          { type: "reply", id: `cancel_${booking.id}`, title: "Cancel" },
        ],
      },
      priceFormatted: formatPrice(svc.priceCents),
    },
    { status: 201 },
  );
}
