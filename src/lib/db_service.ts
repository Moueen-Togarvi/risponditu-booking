/**
 * src/lib/db_service.ts
 * ------------------------------------------------------------------
 * The single data-access surface for the RispondiTu platform — the
 * Next.js equivalent of the production `db_service.py`.
 *
 * Hard rule (from AGENTS.md): every read/write to tenant data MUST flow
 * through this module. Route handlers and components must never touch
 * `db` directly, so the fallback hierarchy (PostgreSQL ➡️ Sheets ➡️
 * DEMO_SHOPS) stays enforceable in one place.
 */

import { db } from "@/lib/db";
import { generateSlotsForDate } from "@/lib/availability";
import type {
  Shop,
  Service,
  Operator,
  BusinessHour,
  Booking,
  Prisma,
} from "@prisma/client";
import { resolveWithFallback } from "@/postrgres/fallback-chain";

// ---------- Public read models (snake_case-ish DTOs for the API) ----------

export interface ShopPublic {
  id: string;
  slug: string;
  businessName: string;
  shortDescription: string;
  logoUrl: string | null;
  coverImageUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentTextColor: string;
  whatsappPhone: string;
  ownerName: string;
  ownerEmail: string;
  address: string;
  city: string;
  enableMultiService: boolean;
  showOperator: boolean;
  slotDurationMinutes: number;
  timezone: string;
  weeklyHours: WeeklyHoursEntry[];
}

export interface WeeklyHoursEntry {
  dayOfWeek: number;
  openTime: string;
  closeTime: string;
  isClosed: boolean;
}

export interface ServicePublic {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  priceCents: number;
  priceFormatted: string;
  category: string | null;
}

export interface OperatorPublic {
  id: string;
  name: string;
  role: string;
  avatarUrl: string | null;
  serviceIds: string[];
}

export interface BookingPublic {
  id: string;
  serviceId: string;
  serviceName: string;
  operatorId: string | null;
  operatorName: string | null;
  customerName: string;
  customerPhone: string;
  date: string; // ISO
  durationMinutes: number;
  priceCents: number;
  priceFormatted: string;
  status: string;
}

// ---------- Formatting helpers ----------

export function formatPrice(cents: number, currency = "EUR"): string {
  const symbols: Record<string, string> = { EUR: "€", USD: "$", GBP: "£" };
  const symbol = symbols[currency] ?? "";
  return `${symbol}${(cents / 100).toFixed(2)}`;
}

const DAY_NAMES_EN = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
export function dayNameEn(dayOfWeek: number): string {
  return DAY_NAMES_EN[dayOfWeek] ?? "";
}
/** @deprecated alias kept for any external importers. */
export const dayNameIt = dayNameEn;

// ---------- DEMO_SHOPS fallback tier ----------
// Minimal in-memory demo tenant used only when the primary DB has no row.
// Mirrors the DEMO_SHOPS tier of the production fallback chain.

const DEMO_SHOP: ShopPublic = {
  id: "demo",
  slug: "demo",
  businessName: "Demo Salon",
  shortDescription:
    "Demo salon — no shop was found in the primary database. DEMO_SHOPS fallback is active.",
  logoUrl: null,
  coverImageUrl: null,
  primaryColor: "4A4A4A",
  secondaryColor: "E8E4DF",
  accentTextColor: "FFFFFF",
  whatsappPhone: "+393331234567",
  ownerName: "Demo Owner",
  ownerEmail: "demo@risponditu.example",
  address: "Via Roma 1",
  city: "Roma",
  enableMultiService: false,
  showOperator: true,
  slotDurationMinutes: 30,
  timezone: "Europe/Rome",
  weeklyHours: [
    { dayOfWeek: 1, openTime: "09:00", closeTime: "18:00", isClosed: false },
    { dayOfWeek: 2, openTime: "09:00", closeTime: "18:00", isClosed: false },
    { dayOfWeek: 3, openTime: "09:00", closeTime: "18:00", isClosed: false },
    { dayOfWeek: 4, openTime: "09:00", closeTime: "18:00", isClosed: false },
    { dayOfWeek: 5, openTime: "09:00", closeTime: "18:00", isClosed: false },
    { dayOfWeek: 6, openTime: "09:00", closeTime: "16:00", isClosed: false },
    { dayOfWeek: 0, openTime: "00:00", closeTime: "00:00", isClosed: true },
  ],
};

function toShopPublic(
  shop: Shop & { businessHours: BusinessHour[] },
): ShopPublic {
  return {
    id: shop.id,
    slug: shop.slug,
    businessName: shop.businessName,
    shortDescription: shop.shortDescription,
    logoUrl: shop.logoUrl,
    coverImageUrl: shop.coverImageUrl,
    primaryColor: shop.primaryColor,
    secondaryColor: shop.secondaryColor,
    accentTextColor: shop.accentTextColor,
    whatsappPhone: shop.whatsappPhone,
    ownerName: shop.ownerName,
    ownerEmail: shop.ownerEmail,
    address: shop.address,
    city: shop.city,
    enableMultiService: shop.enableMultiService,
    showOperator: shop.showOperator,
    slotDurationMinutes: shop.slotDurationMinutes,
    timezone: shop.timezone,
    weeklyHours: shop.businessHours
      .map((h) => ({
        dayOfWeek: h.dayOfWeek,
        openTime: h.openTime,
        closeTime: h.closeTime,
        isClosed: h.isClosed,
      }))
      .sort((a, b) => a.dayOfWeek - b.dayOfWeek),
  };
}

// ---------- Shop ----------

export async function getShopBySlug(slug: string): Promise<ShopPublic | null> {
  const resolved = await resolveWithFallback<ShopPublic>({
    primary_db: async () => {
      const shop = await db.shop.findUnique({
        where: { slug },
        include: { businessHours: true },
      });
      return shop ? toShopPublic(shop) : null;
    },
    google_sheets: async () => {
      // Google Sheets tier is not wired in this adaptation; signal miss.
      return null;
    },
    demo_shops: async () => {
      // Only fall back to DEMO_SHOPS when the requested slug is exactly "demo".
      return slug === "demo" ? DEMO_SHOP : null;
    },
  });
  return resolved.data;
}

export async function listShops(): Promise<ShopPublic[]> {
  const shops = await db.shop.findMany({
    include: { businessHours: true },
    orderBy: { businessName: "asc" },
  });
  if (shops.length > 0) return shops.map(toShopPublic);
  return [DEMO_SHOP];
}

// ---------- Services ----------

export async function listServices(shopId: string): Promise<ServicePublic[]> {
  const services = await db.service.findMany({
    where: { shopId, isActive: true },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });
  return services.map((s) => ({
    id: s.id,
    name: s.name,
    description: s.description,
    durationMinutes: s.durationMinutes,
    priceCents: s.priceCents,
    priceFormatted: formatPrice(s.priceCents),
    category: s.category,
  }));
}

// ---------- Operators ----------

export async function listOperators(
  shopId: string,
  serviceId?: string,
): Promise<OperatorPublic[]> {
  const operators = await db.operator.findMany({
    where: { shopId, isActive: true },
    include: { operatorServices: true },
    orderBy: { name: "asc" },
  });
  return operators
    .filter((op) =>
      serviceId
        ? op.operatorServices.some((os) => os.serviceId === serviceId)
        : true,
    )
    .map((op) => ({
      id: op.id,
      name: op.name,
      role: op.role,
      avatarUrl: op.avatarUrl,
      serviceIds: op.operatorServices.map((os) => os.serviceId),
    }));
}

// ---------- Bookings ----------

export async function listBookingsForShopOnDate(
  shopId: string,
  startUtc: Date,
  endUtc: Date,
): Promise<Booking[]> {
  return db.booking.findMany({
    where: {
      shopId,
      date: { gte: startUtc, lt: endUtc },
      status: { in: ["confirmed", "rescheduled"] },
    },
  });
}

export async function findBookingsByPhone(
  shopId: string,
  phone: string,
): Promise<BookingPublic[]> {
  // Compare digits only, and the whole number, so that a partial number can't
  // be used to list other customers' bookings.
  const digits = phone.replace(/\D/g, "").replace(/^00/, "");
  if (digits.length < 8) return [];
  const upcoming = await db.booking.findMany({
    where: { shopId, status: { in: ["confirmed", "rescheduled"] } },
    include: { service: true, operator: true },
    orderBy: { date: "asc" },
  });
  const bookings = upcoming.filter(
    (b) => b.customerPhone.replace(/\D/g, "").replace(/^00/, "") === digits,
  );
  return bookings.map((b) => ({
    id: b.id,
    serviceId: b.serviceId,
    serviceName: b.service.name,
    operatorId: b.operatorId,
    operatorName: b.operator?.name ?? null,
    customerName: b.customerName,
    customerPhone: b.customerPhone,
    date: b.date.toISOString(),
    durationMinutes: b.durationMinutes,
    priceCents: b.priceCents,
    priceFormatted: formatPrice(b.priceCents),
    status: b.status,
  }));
}

export async function getBooking(
  shopId: string,
  bookingId: string,
): Promise<BookingPublic | null> {
  const b = await db.booking.findUnique({
    where: { id: bookingId },
    include: { service: true, operator: true },
  });
  if (!b || b.shopId !== shopId) return null;
  return {
    id: b.id,
    serviceId: b.serviceId,
    serviceName: b.service.name,
    operatorId: b.operatorId,
    operatorName: b.operator?.name ?? null,
    customerName: b.customerName,
    customerPhone: b.customerPhone,
    date: b.date.toISOString(),
    durationMinutes: b.durationMinutes,
    priceCents: b.priceCents,
    priceFormatted: formatPrice(b.priceCents),
    status: b.status,
  };
}

export interface CreateBookingInput {
  shopId: string;
  serviceId: string;
  operatorId: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  date: Date;
  notes?: string;
}

/**
 * Throws unless the time is a free slot inside opening hours. Holds a lock on
 * the shop until the transaction ends, so two people can't take one slot.
 */
async function assertSlotFree(
  tx: Prisma.TransactionClient,
  opts: {
    shopId: string;
    operatorId: string | null;
    date: Date;
    durationMinutes: number;
    ignoreBookingId?: string;
  },
): Promise<void> {
  if (Number.isNaN(opts.date.getTime())) throw new Error("Invalid date.");
  await tx.$queryRaw`SELECT 1 FROM "shops" WHERE "id" = ${opts.shopId} FOR UPDATE`;
  const shop = await tx.shop.findUniqueOrThrow({
    where: { id: opts.shopId },
    include: { businessHours: true },
  });
  const [year, monthIndex, day] = [
    opts.date.getUTCFullYear(),
    opts.date.getUTCMonth(),
    opts.date.getUTCDate(),
  ];
  const bookings = await tx.booking.findMany({
    where: {
      shopId: opts.shopId,
      date: {
        gte: new Date(Date.UTC(year, monthIndex, day)),
        lt: new Date(Date.UTC(year, monthIndex, day + 1)),
      },
      status: { in: ["confirmed", "rescheduled"] },
      ...(opts.ignoreBookingId ? { id: { not: opts.ignoreBookingId } } : {}),
    },
    select: { date: true, durationMinutes: true, operatorId: true },
  });
  const slot = generateSlotsForDate({
    shop,
    businessHours: shop.businessHours,
    year,
    monthIndex,
    day,
    bookings,
    operatorId: opts.operatorId,
    serviceDurationMinutes: opts.durationMinutes,
  }).find((s) => s.iso === opts.date.toISOString());
  if (!slot?.available) {
    throw new Error("Slot no longer available — please pick another time.");
  }
}

export async function createBooking(
  input: CreateBookingInput,
): Promise<BookingPublic> {
  const [shop, service] = await Promise.all([
    db.shop.findUnique({ where: { id: input.shopId } }),
    db.service.findUnique({ where: { id: input.serviceId } }),
  ]);
  if (!shop || !service || service.shopId !== shop.id) {
    throw new Error("Shop or service not found for booking.");
  }

  if (input.operatorId) {
    const operator = await db.operator.findUnique({ where: { id: input.operatorId } });
    if (!operator || operator.shopId !== shop.id) throw new Error("Stylist not found.");
  }

  const created = await db.$transaction(async (tx) => {
    await assertSlotFree(tx, {
      shopId: shop.id,
      operatorId: input.operatorId,
      date: input.date,
      durationMinutes: service.durationMinutes,
    });
    return tx.booking.create({
      data: {
        shopId: input.shopId,
        serviceId: input.serviceId,
        operatorId: input.operatorId,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        customerEmail: input.customerEmail ?? null,
        date: input.date,
        durationMinutes: service.durationMinutes,
        priceCents: service.priceCents,
        status: "confirmed",
        notes: input.notes ?? null,
      },
      include: { service: true, operator: true },
    });
  });

  return {
    id: created.id,
    serviceId: created.serviceId,
    serviceName: created.service.name,
    operatorId: created.operatorId,
    operatorName: created.operator?.name ?? null,
    customerName: created.customerName,
    customerPhone: created.customerPhone,
    date: created.date.toISOString(),
    durationMinutes: created.durationMinutes,
    priceCents: created.priceCents,
    priceFormatted: formatPrice(created.priceCents),
    status: created.status,
  };
}

export async function cancelBooking(
  shopId: string,
  bookingId: string,
): Promise<BookingPublic | null> {
  const existing = await db.booking.findUnique({ where: { id: bookingId } });
  if (!existing || existing.shopId !== shopId) return null;
  const updated = await db.booking.update({
    where: { id: bookingId },
    data: { status: "cancelled" },
    include: { service: true, operator: true },
  });
  return {
    id: updated.id,
    serviceId: updated.serviceId,
    serviceName: updated.service.name,
    operatorId: updated.operatorId,
    operatorName: updated.operator?.name ?? null,
    customerName: updated.customerName,
    customerPhone: updated.customerPhone,
    date: updated.date.toISOString(),
    durationMinutes: updated.durationMinutes,
    priceCents: updated.priceCents,
    priceFormatted: formatPrice(updated.priceCents),
    status: updated.status,
  };
}

export async function rescheduleBooking(
  shopId: string,
  bookingId: string,
  newDate: Date,
): Promise<BookingPublic | null> {
  const existing = await db.booking.findUnique({ where: { id: bookingId } });
  if (!existing || existing.shopId !== shopId) return null;

  if (existing.status === "cancelled") throw new Error("This booking was cancelled.");

  const updated = await db.$transaction(async (tx) => {
    await assertSlotFree(tx, {
      shopId,
      operatorId: existing.operatorId,
      date: newDate,
      durationMinutes: existing.durationMinutes,
      ignoreBookingId: bookingId,
    });
    return tx.booking.update({
      where: { id: bookingId },
      data: { date: newDate, status: "rescheduled" },
      include: { service: true, operator: true },
    });
  });
  return {
    id: updated.id,
    serviceId: updated.serviceId,
    serviceName: updated.service.name,
    operatorId: updated.operatorId,
    operatorName: updated.operator?.name ?? null,
    customerName: updated.customerName,
    customerPhone: updated.customerPhone,
    date: updated.date.toISOString(),
    durationMinutes: updated.durationMinutes,
    priceCents: updated.priceCents,
    priceFormatted: formatPrice(updated.priceCents),
    status: updated.status,
  };
}

// ---------- Notifications (B2B owner alert + B2C WhatsApp) ----------

export interface NotificationPayload {
  type:
    | "b2b_alert"
    | "b2c_confirmation"
    | "b2c_reminder"
    | "b2c_cancellation"
    | "b2c_rescheduled";
  channel: "whatsapp" | "email" | "webhook";
  recipient: string;
  body: string;
  template?: string;
  buttons?: { id: string; title: string }[];
}

export async function logNotification(
  shopId: string,
  payload: NotificationPayload,
): Promise<void> {
  await db.notification.create({
    data: {
      shopId,
      type: payload.type,
      channel: payload.channel,
      recipient: payload.recipient,
      payload: JSON.stringify(payload),
      // Nothing is delivered yet: no WhatsApp or email provider is connected.
      status: "queued",
    },
  });
}

export async function listRecentNotifications(
  shopId: string,
  take = 25,
): Promise<{
  type: string;
  channel: string;
  recipient: string;
  payload: string;
  createdAt: Date;
}[]> {
  const rows = await db.notification.findMany({
    where: { shopId },
    orderBy: { createdAt: "desc" },
    take,
  });
  return rows.map((r) => ({
    type: r.type,
    channel: r.channel,
    recipient: r.recipient,
    payload: r.payload,
    createdAt: r.createdAt,
  }));
}

// ---------- Reviews & ratings ----------

export interface ReviewPublic {
  id: string;
  customerName: string;
  rating: number;
  comment: string | null;
  serviceName: string | null;
  createdAt: string;
}

export interface ReviewSummary {
  average: number;
  count: number;
  distribution: { 5: number; 4: number; 3: number; 2: number; 1: number };
  recent: ReviewPublic[];
}

export async function getShopReviewSummary(shopId: string): Promise<ReviewSummary> {
  const [agg, recent] = await Promise.all([
    db.review.groupBy({
      by: ["rating"],
      where: { shopId },
      _count: true,
    }),
    db.review.findMany({
      where: { shopId },
      include: { service: true },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
  ]);

  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } as Record<number, number>;
  let total = 0;
  let count = 0;
  for (const row of agg) {
    distribution[row.rating] = row._count;
    total += row.rating * row._count;
    count += row._count;
  }

  return {
    average: count > 0 ? Math.round((total / count) * 10) / 10 : 0,
    count,
    distribution: distribution as ReviewSummary["distribution"],
    recent: recent.map((r) => ({
      id: r.id,
      customerName: r.customerName,
      rating: r.rating,
      comment: r.comment,
      serviceName: r.service?.name ?? null,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}

export async function createReview(input: {
  shopId: string;
  serviceId?: string | null;
  bookingId?: string | null;
  customerName: string;
  customerPhone: string;
  rating: number;
  comment?: string;
}): Promise<ReviewPublic> {
  const clamped = Math.max(1, Math.min(5, Math.round(input.rating)));
  const created = await db.review.create({
    data: {
      shopId: input.shopId,
      serviceId: input.serviceId ?? null,
      bookingId: input.bookingId ?? null,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      rating: clamped,
      comment: input.comment ?? null,
    },
    include: { service: true },
  });
  return {
    id: created.id,
    customerName: created.customerName,
    rating: created.rating,
    comment: created.comment,
    serviceName: created.service?.name ?? null,
    createdAt: created.createdAt.toISOString(),
  };
}

export type { Prisma };
