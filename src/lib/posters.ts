// Pure. No React, no hooks, no JSX (AGENTS.md § Where code goes).

/**
 * A series' poster address: `<poster_cdn_domain>/storage/v1/object/public/
 * posters/<poster_path>`. The dashboard stores `<series id>/<uuid>.webp` in
 * the public `posters` bucket (D11), a new path for every upload, so a
 * changed poster is a new address and the one-year cache is safe.
 *
 * The domain comes from `reader_config()` (`readerConfigOptions()`), never
 * from code. Null for a missing domain or path, which `Cover` draws as its
 * `surface` box.
 */
export function posterUrl(domain: string | null, path: string | null): string | null {
  if (!domain || !path) return null;
  return `${domain.replace(/\/+$/, "")}/storage/v1/object/public/posters/${path}`;
}
