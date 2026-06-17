import { NextResponse } from "next/server";
import { listShops } from "@/lib/db_service";

export const dynamic = "force-dynamic";

/** GET /api/shops — list all tenant shops for the picker. */
export async function GET() {
  const shops = await listShops();
  return NextResponse.json({ shops });
}
