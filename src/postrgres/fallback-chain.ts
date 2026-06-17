/**
 * postrgres/fallback-chain.ts
 * ------------------------------------------------------------------
 * Encodes the canonical data fallback hierarchy of the platform:
 *
 *     PostgreSQL (Primary DB) ➡️ Google Sheets ➡️ DEMO_SHOPS
 *
 * In this Next.js adaptation the Primary DB is Prisma+SQLite. The Google
 * Sheets and DEMO_SHOPS tiers are represented as graceful in-memory
 * fallbacks so the UI never hard-fails when a tenant record is missing.
 */

export type FallbackTier = "primary_db" | "google_sheets" | "demo_shops";

export interface FallbackResult<T> {
  data: T;
  tier: FallbackTier;
  warned: boolean;
}

export const FALLBACK_ORDER: FallbackTier[] = [
  "primary_db",
  "google_sheets",
  "demo_shops",
];

/**
 * Runs the resolver chain. Each tier returns `null` to signal "miss" so the
 * next tier is attempted. The first non-null wins.
 */
export async function resolveWithFallback<T>(
  tiers: Record<FallbackTier, () => Promise<T | null>>,
): Promise<FallbackResult<T>> {
  for (const tier of FALLBACK_ORDER) {
    const result = await tiers[tier]();
    if (result !== null && result !== undefined) {
      return { data: result, tier, warned: tier !== "primary_db" };
    }
  }
  throw new Error("All fallback tiers exhausted — no data source available.");
}
