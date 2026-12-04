import type { ContextChipIconRef } from "./composerChipPresentation";
import { CONTEXT_CHIP_ICON_SOURCES, PROVIDER_CHIP_ICONS } from "./contextChipIcons.generated";
import { markdownFileIconSource, markdownIconAssetUri } from "./markdownFileIcons";

export function contextChipIconSource(icon: ContextChipIconRef) {
  return icon.kind === "chip"
    ? CONTEXT_CHIP_ICON_SOURCES[icon.name]
    : markdownFileIconSource(icon.name);
}

export function contextChipIconUri(icon: ContextChipIconRef): string | null {
  return markdownIconAssetUri(contextChipIconSource(icon)) ?? null;
}

// ACP registry icons are SVG, which native chips cannot decode.
const isRasterIconUrl = (url: string | undefined): url is string =>
  url !== undefined && url !== "" && !/\.svg(?:$|[?#])/iu.test(url);

/**
 * A provider's own raster image when it may load (the remote image gate), else its bundled logo,
 * else a generic glyph; colored logos carry an accent.
 */
export function modelChipIcon(
  model: { readonly driver: string; readonly iconUrl?: string | undefined },
  mayLoad: (href: string) => boolean,
): (typeof PROVIDER_CHIP_ICONS)[string] {
  if (isRasterIconUrl(model.iconUrl) && mayLoad(model.iconUrl)) {
    return { source: { uri: model.iconUrl }, tintsIcon: false };
  }
  return (
    PROVIDER_CHIP_ICONS[model.driver] ?? { source: CONTEXT_CHIP_ICON_SOURCES.bot, tintsIcon: true }
  );
}

export function modelChipIconUri(
  model: Parameters<typeof modelChipIcon>[0],
  mayLoad: (href: string) => boolean,
): string | null {
  return markdownIconAssetUri(modelChipIcon(model, mayLoad).source) ?? null;
}
