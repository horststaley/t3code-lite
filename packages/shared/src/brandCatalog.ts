import { hashContent } from "gt-i18n/internal";

import { CLI_NAME, NOT_COMMAND, PRODUCT_NAME, rebrandText, SHORTHAND } from "./brand.ts";

// Translations also write the name as a compound, as German does in "T3-Code-Server".
const UPSTREAM_COMPOUND = /T3-Code/g;
const PRODUCT_COMPOUND = PRODUCT_NAME.replaceAll(" ", "-");

// And the command joined to the words around it: German compounds ("t3-Befehl"), Korean particles
// ("t3를") and full-width punctuation ("重启 t3。").
const TRANSLATED_COMMAND = /(?<=^|[\s`'"(])t3(?=-\p{Lu}|\p{Script=Hangul}|[。，、：；！？）])/gu;

const rebrandTranslation = (text: string) => {
  const renamed = rebrandText(text).replace(UPSTREAM_COMPOUND, PRODUCT_COMPOUND);
  return NOT_COMMAND.test(renamed) ? renamed : renamed.replace(TRANSLATED_COMMAND, CLI_NAME);
};

// A translation of a message whose English names the app only by the shorthand writes "T3" as a
// word, in a compound ("T3-Threads") or with a Swedish genitive ("T3:s"). T3 Tools' services, in
// any form ("T3 Connects", "T3-Chat"), and code (`T3.workflow`) stay, should a translation name
// them where its English doesn't.
const renameShorthand = (text: string) =>
  text
    .replace(
      /(?<![\w-])T3(?!-(?:Connect|Chat|Tools|Account|account|Relay|relay))-(?=\p{L})/gu,
      `${PRODUCT_COMPOUND}-`,
    )
    .replace(/(?<![\w-])T3:s(?!\w)/g, `${PRODUCT_NAME}s`)
    .replace(
      /(?<![\w-])T3(?![\w-]|:s|\.\w| (?:Connect|Chat|Tools|Account|account|Relay|relay))/g,
      PRODUCT_NAME,
    );

/** Whether some string in a message passes `test`. */
const someString = (value: unknown, test: (text: string) => boolean): boolean =>
  typeof value === "string"
    ? test(value)
    : value !== null &&
      typeof value === "object" &&
      Object.values(value).some((entry) => someString(entry, test));

const namesShorthand = (source: unknown) =>
  someString(source, (text) => text.search(SHORTHAND) !== -1);
// Once renamed, only T3 Tools' services, code and upstream's name kept on purpose say "T3".
const keepsT3 = (renamedSource: unknown) =>
  someString(renamedSource, (text) => /\bT3\b/.test(text));

/**
 * English messages that name the app by the shorthand beside a "T3" that stays. Their translations
 * get only the listed phrases renamed, as English does: which other "T3" is the app, no rule can tell.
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
    if (namesShorthand(source) && !keepsT3(renamedSource)) {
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
