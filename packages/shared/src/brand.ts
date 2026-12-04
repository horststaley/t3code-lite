/** The fork's own name. Builds put it wherever upstream's product name shows. */
export const PRODUCT_NAME = "V3 Studio";

/**
 * Where the fork differs from T3 Code to the OS, so both install side by side: app ids, URL
 * schemes, the home folder and background service names.
 */
export const APP_ID = "io.github.horststaley.v3studio";
export const APP_SCHEME = "v3studio";
export const HOME_DIRECTORY_NAME = ".v3studio";

/**
 * Upstream's name as builds replace it: with a plain space. Where it must stay, as in the
 * attribution below, write it with a no-break space (`T3\u00a0Code`).
 */
export const UPSTREAM_NAME = /T3\x20Code/g;

/** Upstream's name where it must stay, as in the notice below. */
export const UPSTREAM_DISPLAY_NAME = "T3\u00a0Code";

/** Shown wherever the fork introduces itself, so nobody takes it for T3 Code. */
export const UNOFFICIAL_NOTICE = `${PRODUCT_NAME} is an unofficial fork based on the ${UPSTREAM_DISPLAY_NAME} source code. It is not affiliated with, endorsed by, or maintained by T3 Tools, Inc.`;

export function rebrandText(text: string): string {
  return text.replace(UPSTREAM_NAME, PRODUCT_NAME);
}

/** A JSON-like value with `rename` applied to every string. */
export function mapStrings<T>(value: T, rename: (text: string) => string): T {
  if (typeof value === "string") return rename(value) as T;
  if (Array.isArray(value)) return value.map((entry) => mapStrings(entry, rename)) as T;
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, mapStrings(entry, rename)]),
    ) as T;
  }
  return value;
}

/** A JSON-like value with the product renamed in every string. */
export function rebrandValue<T>(value: T): T {
  return mapStrings(value, rebrandText);
}

// Drive or root, or a Windows share. Paths name the user's folders, which keep their names.
const ABSOLUTE_PATH = /^(?:\/|[A-Za-z]:[\\/]|\\\\)/u;

/** A build config with the product renamed in every string except absolute paths. */
export function rebrandConfig<T>(value: T): T {
  return mapStrings(value, (text) => (ABSOLUTE_PATH.test(text) ? text : rebrandText(text)));
}
