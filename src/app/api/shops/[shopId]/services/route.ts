import { NextResponse } from "next/server";
import { getShopBySlug, listServices, listOperators } from "@/lib/db_service";

export const dynamic = "force-dynamic";

/** GET /api/shops/[shopId]/services — services (+ operators if show_operator). */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ shopId: string }> },
) {
  const { shopId } = await params;
  const shop = await getShopBySlug(shopId);
  if (!shop) {
    return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  }
  const services = await listServices(shop.id);
  const operators = shop.showOperator ? await listOperators(shop.id) : [];
  return NextResponse.json({ services, operators, enableMultiService: shop.enableMultiService, showOperator: shop.showOperator });
}
