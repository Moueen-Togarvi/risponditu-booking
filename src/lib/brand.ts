/**
 * src/lib/brand.ts
 * ------------------------------------------------------------------
 * Helpers to convert the per-tenant hand-picked brand palette (hex without
 * leading #) into CSS custom properties. Colors are NEVER AI-generated —
 * they come straight from the shop row seeded by `scripts/seed.ts`.
 */

export interface BrandPalette {
  primary: string; // hex without #
  secondary: string;
  accentText: string;
}

function normalizeHex(hex: string): string {
  const clean = hex.replace(/^#/, "").toLowerCase();
  return clean.length === 3
    ? clean
        .split("")
        .map((c) => c + c)
        .join("")
    : clean;
}

/** Returns rgba() with alpha for a hex color. */
export function hexToRgba(hex: string, alpha = 1): string {
  const h = normalizeHex(hex);
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Contrast-correct text color (black or white) for a given bg hex. */
export function readableTextOn(hex: string): string {
  const h = normalizeHex(hex);
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  const luminance =
    0.2126 * (r <= 0.03928 ? r / 12.92 : ((r + 0.055) / 1.055) ** 2.4) +
    0.7152 * (g <= 0.03928 ? g / 12.92 : ((g + 0.055) / 1.055) ** 2.4) +
    0.0722 * (b <= 0.03928 ? b / 12.92 : ((b + 0.055) / 1.055) ** 2.4);
  return luminance > 0.55 ? "#1c1917" : "#ffffff";
}

/**
 * Produces the CSS variable declarations for a brand palette, scoped to a
 * selector. These override the default shadcn `--primary` / `--accent` so
 * every shadcn component automatically inherits the salon's branding.
 */
export function brandStyleAttribute(palette: BrandPalette): React.CSSProperties {
  const primary = normalizeHex(palette.primary);
  const secondary = normalizeHex(palette.secondary);
  const accentText = normalizeHex(palette.accentText);
  return {
    // We expose both the raw brand vars and the shadcn overrides.
    ["--brand-primary" as string]: `#${primary}`,
    ["--brand-secondary" as string]: `#${secondary}`,
    ["--brand-primary-soft" as string]: hexToRgba(primary, 0.12),
    ["--brand-primary-softer" as string]: hexToRgba(primary, 0.06),
    ["--brand-primary-contrast" as string]: `#${accentText}`,
    ["--brand-ring" as string]: hexToRgba(primary, 0.35),
    ["--brand-gradient" as string]: `linear-gradient(135deg, #${primary} 0%, ${hexToRgba(primary, 0.78)} 55%, ${hexToRgba(primary, 0.55)} 100%)`,
    ["--brand-gradient-soft" as string]: `linear-gradient(135deg, ${hexToRgba(primary, 0.14)} 0%, ${hexToRgba(secondary, 0.55)} 100%)`,
    // shadcn overrides
    ["--primary" as string]: `#${primary}`,
    ["--primary-foreground" as string]: `#${accentText}`,
    ["--accent" as string]: `#${secondary}`,
    ["--ring" as string]: `#${primary}`,
    ["--sidebar-primary" as string]: `#${primary}`,
  } as React.CSSProperties;
}

/** Initials monogram for shops without a logo asset. */
export function monogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "•";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}
