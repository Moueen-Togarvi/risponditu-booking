import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  cancelBooking,
  rescheduleBooking,
  logNotification,
} from "@/lib/db_service";

export const dynamic = "force-dynamic";

/** Meta signs every request with the app secret. Without one, nothing is accepted. */
function isFromMeta(rawBody: string, header: string | null): boolean {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret || !header) return false;
  const expected = Buffer.from(
    `sha256=${createHmac("sha256", secret).update(rawBody).digest("hex")}`,
  );
  const received = Buffer.from(header);
  return received.length === expected.length && timingSafeEqual(received, expected);
}

/**
 * POST /api/webhooks/whatsapp
 *
 * Meta Cloud API webhook receiver. Handles two quick-reply button ids:
 *   - reschedule_<bookingId>  → needs a follow-up date (here: +24h default
 *     if no date param supplied, mirroring the conversational flow)
 *   - cancel_<bookingId>      → cancels the booking + updates Calendar slot
 *
 * Mirrors the production blueprint `blueprints/webhook.py`.
 */
export async function POST(req: Request) {
  const rawBody = await req.text();
  if (!isFromMeta(rawBody, req.headers.get("x-hub-signature-256"))) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  // Meta Cloud API wraps the actual message inside entry[].changes[].value
  const entry = (payload as { entry?: { changes?: { value?: { messages?: unknown[] } }[] }[] })?.entry?.[0];
  const messages = entry?.changes?.[0]?.value?.messages;

  if (!Array.isArray(messages) || messages.length === 0) {
    // Verify-only pings from Meta (hub.challenge) are GET; this POST is a no-op.
    return NextResponse.json({ ok: true, handled: false });
  }

  const msg = messages[0] as {
    type?: string;
    interactive?: { type?: string; button_reply?: { id?: string } };
    from?: string;
  };

  if (msg?.type !== "interactive" || !msg.interactive?.button_reply?.id) {
    return NextResponse.json({ ok: true, handled: false, reason: "not a button reply" });
  }

  const buttonId = msg.interactive.button_reply.id;
  const fromPhone = msg.from ? `+${msg.from}` : "";

  const match = /^(reschedule|cancel)_(.+)$/.exec(buttonId);
  if (!match) {
    return NextResponse.json({ ok: true, handled: false, reason: `unknown button id: ${buttonId}` });
  }

  const [, action, bookingId] = match;
  const booking = await db.booking.findUnique({
    where: { id: bookingId },
    include: { shop: true },
  });
  if (!booking) {
    return NextResponse.json({ ok: true, handled: false, reason: "booking not found" });
  }

  if (action === "cancel") {
    await cancelBooking(booking.shopId, bookingId);
    await logNotification(booking.shopId, {
      type: "b2c_cancellation",
      channel: "whatsapp",
      recipient: fromPhone || booking.customerPhone,
      body: `Booking ${bookingId} cancelled via WhatsApp quick-reply.`,
      template: "booking_cancellation_v1",
    });
    // Google Calendar slot update would go here (calendar_service.updateSlot)
    return NextResponse.json({
      ok: true,
      handled: true,
      action: "cancel",
      bookingId,
      shopId: booking.shopId,
    });
  }

  // reschedule: default +24h (the conversational flow would normally ask for a date)
  const newDate = new Date(booking.date.getTime() + 24 * 60 * 60_000);
  try {
    const updated = await rescheduleBooking(booking.shopId, bookingId, newDate);
    await logNotification(booking.shopId, {
      type: "b2c_rescheduled",
      channel: "whatsapp",
      recipient: fromPhone || booking.customerPhone,
      body: `Booking rescheduled via WhatsApp quick-reply to ${newDate.toLocaleString("en-US", { timeZone: "UTC" })}.`,
      template: "booking_rescheduled_v1",
    });
    return NextResponse.json({
      ok: true,
      handled: true,
      action: "reschedule",
      bookingId,
      shopId: booking.shopId,
      newDate: updated?.date,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "reschedule failed" },
      { status: 409 },
    );
  }
}

/** Meta webhook verification (hub.challenge echo). */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const challenge = url.searchParams.get("hub.challenge");
  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN;
  if (challenge) {
    if (!verifyToken || url.searchParams.get("hub.verify_token") !== verifyToken) {
      return NextResponse.json({ error: "invalid verify token" }, { status: 403 });
    }
    return new NextResponse(challenge, { status: 200, headers: { "content-type": "text/plain" } });
  }
  return NextResponse.json({ ok: true });
}
