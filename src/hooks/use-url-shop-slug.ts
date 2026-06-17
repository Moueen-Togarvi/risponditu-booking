"use client";

import { useSyncExternalStore, useCallback } from "react";

/**
 * useUrlShopSlug
 * ------------------------------------------------------------------
 * Reads the `?shop_id=` query param from the URL in an SSR-safe way.
 *
 * Uses `useSyncExternalStore` so that:
 *   - the server snapshot is always `null` (matches SSR HTML), and
 *   - the client snapshot is the real slug — but only AFTER hydration,
 *     which eliminates the hydration mismatch that occurred when a
 *     `useState` initializer read `window.location` directly.
 *
 * User-driven navigation (selecting / changing a shop) is handled by
 * `navigateToShop`, which calls `history.pushState` and dispatches a
 * synthetic `locationchange` event that the store subscribes to
 * (`pushState` itself does not fire `popstate`).
 */

const LOCATION_CHANGE = "risponditu:locationchange";

function subscribe(callback: () => void): () => void {
  window.addEventListener("popstate", callback);
  window.addEventListener(LOCATION_CHANGE, callback);
  return () => {
    window.removeEventListener("popstate", callback);
    window.removeEventListener(LOCATION_CHANGE, callback);
  };
}

function getClientSlug(): string | null {
  return new URLSearchParams(window.location.search).get("shop_id");
}

function getServerSlug(): string | null {
  return null;
}

/** Reactive `?shop_id=` value (null on server + first hydration paint). */
export function useUrlShopSlug(): string | null {
  return useSyncExternalStore(subscribe, getClientSlug, getServerSlug);
}

/** Programmatically navigate to a shop (or back to the picker if null). */
export function navigateToShop(slug: string | null): void {
  const url = new URL(window.location.href);
  if (slug) url.searchParams.set("shop_id", slug);
  else url.searchParams.delete("shop_id");
  window.history.pushState({}, "", url.toString());
  window.dispatchEvent(new Event(LOCATION_CHANGE));
}

/** Replace the current URL without adding a history entry. */
export function replaceShopSlug(slug: string | null): void {
  const url = new URL(window.location.href);
  if (slug) url.searchParams.set("shop_id", slug);
  else url.searchParams.delete("shop_id");
  window.history.replaceState({}, "", url.toString());
  window.dispatchEvent(new Event(LOCATION_CHANGE));
}

/** Helper hook: returns a stable callback to navigate to a shop. */
export function useNavigateToShop(): (slug: string | null) => void {
  return useCallback((slug: string | null) => navigateToShop(slug), []);
}
