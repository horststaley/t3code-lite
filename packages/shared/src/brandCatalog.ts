import { hashContent } from "gt-i18n/internal";

import {
  CLI_NAME,
  JOINS_T3,
  KEPT_T3_STEM,
  NOT_COMMAND,
  PRODUCT_NAME,
  rebrandText,
  SHORTHAND,
} from "./brand.ts";

// A hyphen as a translation writes it: ASCII, a Unicode dash such as the non-breaking "‑", or soft.
const DASH = String.raw`\p{Pd}\u00ad`;

// Translations also write the name as a compound, as German does in "T3-Code-Server".
const UPSTREAM_COMPOUND = new RegExp(String.raw`T3[${DASH}]Code`, "gu");
const PRODUCT_COMPOUND = PRODUCT_NAME.replaceAll(" ", "-");

// And the command joined to the words around it: German compounds ("t3-Befehl"), Korean particles
// ("t3를") and full-width punctuation ("重启 t3。").
const TRANSLATED_COMMAND = /(?<=^|[\s`'"(])t3(?=-\p{Lu}|\p{Script=Hangul}|[。，、：；！？）])/gu;

const rebrandTranslation = (text: string) => {
  const renamed = rebrandText(text).replace(UPSTREAM_COMPOUND, PRODUCT_COMPOUND);
  return NOT_COMMAND.test(renamed) ? renamed : renamed.replace(TRANSLATED_COMMAND, CLI_NAME);
};

const SHORTHAND_COMPOUND = new RegExp(String.raw`(?<![${JOINS_T3}])T3([${DASH}])(?=\p{L})`, "gu");
const SHORTHAND_GENITIVE = new RegExp(String.raw`(?<![${JOINS_T3}])T3:s(?!\w)`, "gu");
const SHORTHAND_WORD = new RegExp(
  String.raw`(?<![${JOINS_T3}])T3(?![\w${DASH}]|:s|\u00a0Code)`,
  "gu",
);

// A translation of a message whose English names the app only by the shorthand writes "T3" as a
// word, in a compound ("T3-Threads") or with a Swedish genitive ("T3:s").
const renameShorthand = (text: string) =>
  text
    .replace(SHORTHAND_COMPOUND, `${PRODUCT_COMPOUND}$1`)
    .replace(SHORTHAND_GENITIVE, `${PRODUCT_NAME}s`)
    .replace(SHORTHAND_WORD, PRODUCT_NAME);

/** How many times `pattern` (global) matches across a message's strings. */
const countIn = (value: unknown, pattern: RegExp): number =>
  typeof value === "string"
    ? (value.match(pattern)?.length ?? 0)
    : value !== null && typeof value === "object"
      ? Object.values(value).reduce((sum: number, entry) => sum + countIn(entry, pattern), 0)
      : 0;

const namesShorthand = (source: unknown) => countIn(source, SHORTHAND) > 0;
// Once renamed, only T3 Tools' services, code and upstream's name kept on purpose say "T3".
const keepsT3 = (renamedSource: unknown) => countIn(renamedSource, /\bT3\b/g) > 0;
// A "T3" in a translation as written that `renameShorthand` would rename: not upstream's full name,
// which is renamed first, inflected too ("T3 Codes"), or kept with a no-break space.
const TRANSLATED_T3 = new RegExp(String.raw`(?<![${JOINS_T3}])T3(?!\w|[ \u00a0${DASH}]Code)`, "gu");

/**
 * Whether a translation's every "T3" names the app: its English names the app by the shorthand
 * alone, the translation as written names no kept "T3" in any form, and it says "T3" no more often
 * than its English names the app. Any other is left as translated: which of its "T3"s is the app,
 * or code and T3 Tools' services, no rule can tell.
 */
const translatesShorthand = (source: unknown, renamedSource: unknown, translation: unknown) =>
  namesShorthand(source) &&
  !keepsT3(renamedSource) &&
  countIn(translation, KEPT_T3_STEM) === 0 &&
  countIn(translation, TRANSLATED_T3) <= countIn(source, SHORTHAND);

/**
 * English messages that name the app by the shorthand beside a "T3" that stays. Their translations
 * get only the listed phrases renamed, as English does.
 */
export function mixedShorthandMessages(english: Readonly<Record<string, unknown>>): string[] {
  return Object.entries(english)
    .filter(([, source]) => namesShorthand(source) && keepsT3(rebrandMessage(source, rebrandText)))
    .map(([key]) => key);
}

/**
 * A message with `rename` applied to every string. An element's children sit under `c`, where a
 * bare `t3` is the command shown (`<code>t3</code>`), not an id, so it is renamed too.
 */
function rebrandMessage(value: unknown, rename: (text: string) => string): unknown {
  if (typeof value === "string") return rename(value);
  if (Array.isArray(value)) return value.map((entry) => rebrandMessage(entry, rename));
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => [
      key,
      key === "c" && entry === "t3" ? CLI_NAME : rebrandMessage(entry, rename),
    ]),
  );
}

/**
 * A translation catalog with the product, its command and, where the English names it so, the app's
 * shorthand renamed. A message GT hashes at runtime is hashed from its renamed English, so its
 * translation is also filed under that hash.
 */
export function rebrandCatalog(
  catalog: Readonly<Record<string, unknown>>,
  english: Readonly<Record<string, unknown>>,
): Record<string, unknown> {
  const renamed = rebrandMessage({ ...catalog }, rebrandTranslation) as Record<string, unknown>;
  for (const [key, source] of Object.entries(english)) {
    if (!(key in catalog)) continue;
    const renamedSource = rebrandMessage(source, rebrandText);
    if (translatesShorthand(source, renamedSource, catalog[key])) {
      renamed[key] = rebrandMessage(renamed[key], renameShorthand);
    }
    if (JSON.stringify(renamedSource) === JSON.stringify(source)) continue;
    for (const $format of ["MESSAGE_TREE", "JSX"] as const) {
      if (hashContent(source as never, { $format }) !== key) continue;
      renamed[hashContent(renamedSource as never, { $format })] = renamed[key];
    }
  }
  return renamed;
}
