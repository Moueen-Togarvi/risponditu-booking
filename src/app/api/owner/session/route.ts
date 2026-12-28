import { NextResponse } from "next/server";
import { checkOwnerPassword, createOwnerSession, endOwnerSession } from "@/lib/owner-auth";

export const dynamic = "force-dynamic";

/** POST /api/owner/session — sign in with { password }. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { password?: unknown } | null;
  if (typeof body?.password !== "string" || !checkOwnerPassword(body.password)) {
    return NextResponse.json({ error: "Wrong password" }, { status: 401 });
  }
  if (!(await createOwnerSession())) {
    return NextResponse.json({ error: "Owner sign-in is not set up" }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}

/** DELETE /api/owner/session — sign out. */
export async function DELETE() {
  await endOwnerSession();
  return NextResponse.json({ ok: true });
}
