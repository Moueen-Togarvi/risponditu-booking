import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

/**
 * Owner sign-in. One password (OWNER_PASSWORD) opens the owner screens of
 * every salon; the browser then holds a signed, expiring cookie.
 */

const COOKIE_NAME = "owner_session";
const SESSION_SECONDS = 60 * 60 * 24 * 7;

function equal(a: string, b: string): boolean {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}

/** The password is part of the key, so changing it signs everyone out. */
function sign(expires: string): string | null {
  const secret = process.env.SESSION_SECRET;
  const password = process.env.OWNER_PASSWORD;
  if (!secret || !password) return null;
  return createHmac("sha256", `${secret}:${password}`).update(expires).digest("base64url");
}

export function checkOwnerPassword(password: string): boolean {
  const expected = process.env.OWNER_PASSWORD;
  return Boolean(expected) && equal(password, expected!);
}

export async function createOwnerSession(): Promise<boolean> {
  const expires = String(Date.now() + SESSION_SECONDS * 1000);
  const signature = sign(expires);
  if (!signature) return false;
  (await cookies()).set(COOKIE_NAME, `${expires}.${signature}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
  return true;
}

export async function endOwnerSession(): Promise<void> {
  (await cookies()).delete(COOKIE_NAME);
}

/** Returns a 401 response when the visitor is not signed in as an owner. */
export async function requireOwner(): Promise<NextResponse | null> {
  const [expires, signature] = ((await cookies()).get(COOKIE_NAME)?.value ?? "").split(".");
  const expected = expires ? sign(expires) : null;
  if (expected && signature && equal(signature, expected) && Number(expires) > Date.now()) {
    return null;
  }
  return NextResponse.json({ error: "Owner sign-in required" }, { status: 401 });
}
