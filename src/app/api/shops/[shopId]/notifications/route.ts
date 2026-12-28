import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/owner-auth";
import { getShopBySlug, listRecentNotifications } from "@/lib/db_service";

export const dynamic = "force-dynamic";

/** GET /api/shops/[shopId]/notifications — recent B2B/B2C notification log. */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ shopId: string }> },
) {
  const denied = await requireOwner();
  if (denied) return denied;

  const { shopId } = await params;
  const shop = await getShopBySlug(shopId);
  if (!shop) return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  const notifications = await listRecentNotifications(shop.id, 30);
  return NextResponse.json({ notifications });
}
