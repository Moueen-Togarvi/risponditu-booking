import { NextResponse } from "next/server";
import { getShopBySlug, listServices, listOperators } from "@/lib/db_service";

export const dynamic = "force-dynamic";

/** GET /api/shops/[shopId] — full white-label profile for the landing page. */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ shopId: string }> },
) {
  const { shopId } = await params;
  const shop = await getShopBySlug(shopId);
  if (!shop) {
    return NextResponse.json(
      { error: "Shop not found", shopId },
      { status: 404 },
    );
  }
  const [services, operators] = await Promise.all([
    listServices(shop.id),
    listOperators(shop.id),
  ]);
  return NextResponse.json({ shop, services, operators });
}
