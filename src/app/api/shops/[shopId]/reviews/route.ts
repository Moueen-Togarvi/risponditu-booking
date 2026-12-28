import { NextResponse } from "next/server";
import {
  getShopBySlug,
  getShopReviewSummary,
  createReview,
} from "@/lib/db_service";

export const dynamic = "force-dynamic";

/**
 * GET  /api/shops/[shopId]/reviews — aggregate rating + recent reviews.
 * POST /api/shops/[shopId]/reviews — submit a new review.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ shopId: string }> },
) {
  const { shopId } = await params;
  const shop = await getShopBySlug(shopId);
  if (!shop) {
    return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  }
  const summary = await getShopReviewSummary(shop.id);
  return NextResponse.json(summary);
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
    serviceId?: string;
    bookingId?: string;
    customerName: string;
    customerPhone: string;
    rating: number;
    comment?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  if (!body.customerName || !body.customerPhone || !body.rating) {
    return NextResponse.json(
      { error: "customerName, customerPhone, rating are required" },
      { status: 400 },
    );
  }
  if (
    [body.customerName, body.customerPhone, body.comment].some(
      (value) => value != null && (typeof value !== "string" || value.length > 1000),
    )
  ) {
    return NextResponse.json({ error: "One of the fields is not valid" }, { status: 400 });
  }
  if (typeof body.rating !== "number" || body.rating < 1 || body.rating > 5) {
    return NextResponse.json(
      { error: "rating must be a number between 1 and 5" },
      { status: 400 },
    );
  }

  const review = await createReview({
    shopId: shop.id,
    serviceId: body.serviceId,
    bookingId: body.bookingId,
    customerName: body.customerName,
    customerPhone: body.customerPhone,
    rating: body.rating,
    comment: body.comment,
  });

  return NextResponse.json({ review }, { status: 201 });
}
