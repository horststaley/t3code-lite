import { hashContent } from "gt-i18n/internal";

import { rebrandValue, UPSTREAM_NAME } from "./brand.ts";

/**
 * A translation catalog with the product renamed. A message GT hashes at runtime is hashed from
 * its renamed English, so its translation is also filed under that hash.
 */
export function rebrandCatalog(
  catalog: Readonly<Record<string, unknown>>,
  english: Readonly<Record<string, unknown>>,
): Record<string, unknown> {
  const renamed = rebrandValue({ ...catalog });
  for (const [key, source] of Object.entries(english)) {
    if (!(key in catalog) || !JSON.stringify(source).match(UPSTREAM_NAME)) continue;
    for (const $format of ["MESSAGE_TREE", "JSX"] as const) {
      if (hashContent(source as never, { $format }) !== key) continue;
      renamed[hashContent(rebrandValue(source) as never, { $format })] = renamed[key];
    }
  }
  return renamed;
}
