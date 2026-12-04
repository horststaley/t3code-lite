import { hashContent } from "gt-i18n/internal";

import { mapStrings, PRODUCT_NAME, rebrandText, rebrandValue, UPSTREAM_NAME } from "./brand.ts";

// Translations also write the name as a compound, as German does in "T3-Code-Server".
const UPSTREAM_COMPOUND = /T3-Code/g;
const PRODUCT_COMPOUND = PRODUCT_NAME.replaceAll(" ", "-");

const rebrandTranslation = (text: string) =>
  rebrandText(text).replace(UPSTREAM_COMPOUND, PRODUCT_COMPOUND);

/**
 * A translation catalog with the product renamed. A message GT hashes at runtime is hashed from
 * its renamed English, so its translation is also filed under that hash.
 */
export function rebrandCatalog(
  catalog: Readonly<Record<string, unknown>>,
  english: Readonly<Record<string, unknown>>,
): Record<string, unknown> {
  const renamed = mapStrings({ ...catalog }, rebrandTranslation);
  for (const [key, source] of Object.entries(english)) {
    if (!(key in catalog) || !JSON.stringify(source).match(UPSTREAM_NAME)) continue;
    for (const $format of ["MESSAGE_TREE", "JSX"] as const) {
      if (hashContent(source as never, { $format }) !== key) continue;
      renamed[hashContent(rebrandValue(source) as never, { $format })] = renamed[key];
    }
  }
  return renamed;
}
