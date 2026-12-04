function faviconUrlForPage(rawUrl: string | null | undefined, _size = 32): string | null {
  if (!rawUrl || rawUrl.length > 4096) return null;
  try {
    const pageUrl = new URL(rawUrl);
    if (pageUrl.protocol !== "http:" && pageUrl.protocol !== "https:") return null;
    return new URL("/favicon.ico", pageUrl.origin).href;
  } catch {
    return null;
  }
}

const THEMED_FAVICON_BY_HOSTNAME: Readonly<
  Record<string, Readonly<{ light: string; dark: string }>>
> = {
  "github.com": {
    light: "https://github.githubassets.com/favicons/favicon.svg",
    dark: "https://github.githubassets.com/favicons/favicon-dark.svg",
  },
};

function themedFaviconUrlForPage(
  rawUrl: string | null | undefined,
  appearance: "light" | "dark",
): string | null {
  if (!rawUrl || rawUrl.length > 4096) return null;
  try {
    const pageUrl = new URL(rawUrl);
    if (pageUrl.protocol !== "http:" && pageUrl.protocol !== "https:") return null;
    return THEMED_FAVICON_BY_HOSTNAME[pageUrl.hostname.toLowerCase()]?.[appearance] ?? null;
  } catch {
    return null;
  }
}

/** Accepts image URLs supplied by a trusted provider event. */
function explicitFaviconUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl || rawUrl.length > 4096) return null;
  try {
    const url = new URL(rawUrl);
    return url.protocol === "http:" || url.protocol === "https:" || url.protocol === "data:"
      ? url.href
      : null;
  } catch {
    return null;
  }
}

export function toolActivityFaviconUrl(
  icon: {
    readonly pageUrl: string;
    readonly faviconUrl?: string | undefined;
    readonly faviconUrlDark?: string | undefined;
  },
  appearance: "light" | "dark",
  size = 32,
): string | null {
  if (appearance === "dark") {
    return (
      explicitFaviconUrl(icon.faviconUrlDark) ??
      themedFaviconUrlForPage(icon.pageUrl, "dark") ??
      explicitFaviconUrl(icon.faviconUrl) ??
      faviconUrlForPage(icon.pageUrl, size)
    );
  }
  return (
    explicitFaviconUrl(icon.faviconUrl) ??
    themedFaviconUrlForPage(icon.pageUrl, "light") ??
    faviconUrlForPage(icon.pageUrl, size)
  );
}

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * The host a remote image would be fetched from, or null for images that load without asking:
 * data: and blob: URLs, relative paths, and this machine's own servers.
 */
export function remoteImageHost(src: string): string | null {
  // Skips parsing inline data, which can run to megabytes.
  if (/^\s*(?:data|blob):/i.test(src)) return null;
  // Resolved the way the page resolves it, so forms like `\\host/a.png` count as remote. The app
  // may be served over http or https, and `https:host/a.png` is only relative under https.
  for (const base of RELATIVE_IMAGE_BASES) {
    if (!URL.canParse(src, base)) continue;
    const url = new URL(src, base);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (url.origin === base) continue;
    const host = url.hostname.toLowerCase();
    return LOOPBACK_HOSTS.has(host) || host.endsWith(".localhost") ? null : host;
  }
  // A URL the parser rejects is one the page cannot fetch either.
  return null;
}

// Stand in for the app's own origin, where a relative image path resolves.
const RELATIVE_IMAGE_BASES = ["http://relative.invalid", "https://relative.invalid"];

/** Whether a remote image may load without the user asking first. */
export function remoteImageAllowed(
  src: string,
  settings: {
    readonly remoteImagesAutoLoad: boolean;
    readonly remoteImageAllowedHosts: ReadonlyArray<string>;
  },
): boolean {
  if (settings.remoteImagesAutoLoad) return true;
  const host = remoteImageHost(src);
  return host === null || settings.remoteImageAllowedHosts.includes(host);
}
