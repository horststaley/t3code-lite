import { remoteImageAllowed, remoteImageHost } from "@t3tools/shared/favicon";
import { useGT } from "gt-react-native";
import { useMemo, useSyncExternalStore } from "react";
import { View } from "react-native";

import { AppText } from "../components/ui/AppText";
import { Button } from "../components/ui/Button";
import { useAppearancePreferences } from "../features/settings/appearance/AppearancePreferencesProvider";

// Images the user loaded, so a remounted message keeps showing them. Replaced on each change.
let loadedRemoteImages: ReadonlySet<string> = new Set();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Loads held-back images, for the bar's button or a tap on an image's placeholder. */
export function loadRemoteImages(hrefs: ReadonlyArray<string>) {
  loadedRemoteImages = new Set([...loadedRemoteImages, ...hrefs]);
  for (const listener of listeners) listener();
}

/**
 * Whether an image from another site may load now. Its identity changes with the answer, so a
 * resolver built from it is replaced and asks about held-back images again.
 */
export function useRemoteImageMayLoad() {
  const { remoteImagesAutoLoad, remoteImageAllowedHosts } = useAppearancePreferences();
  const loaded = useSyncExternalStore(subscribe, () => loadedRemoteImages);
  return useMemo(() => {
    const settings = { remoteImagesAutoLoad, remoteImageAllowedHosts };
    return (href: string) => loaded.has(href) || remoteImageAllowed(href, settings);
  }, [remoteImagesAutoLoad, remoteImageAllowedHosts, loaded]);
}

/**
 * Says that a message's images from other sites were held back, so those sites do not learn
 * when the user reads it, and loads them on request. Settings can load them all.
 */
export function RemoteImagesBar(props: {
  readonly kind: "images" | "video";
  readonly hrefs: ReadonlyArray<string>;
}) {
  const gt = useGT();
  const { allowRemoteImageHosts } = useAppearancePreferences();
  if (props.hrefs.length === 0) return null;
  const hosts = [...new Set(props.hrefs.flatMap((href) => remoteImageHost(href) ?? []))].sort();
  const host = hosts.length === 1 ? hosts[0] : undefined;
  return (
    <View className="mt-1 gap-1 self-start rounded-lg bg-subtle px-3 py-2">
      <AppText textRole="caption" className="text-foreground-muted">
        {props.kind === "video"
          ? gt`A video from ${{ host: hosts.join(", ") }} is hidden.`
          : gt`Images from ${{ hosts: hosts.join(", ") }} are hidden.`}
      </AppText>
      <View className="flex-row flex-wrap gap-1">
        <Button
          size="compact"
          tone="secondary"
          label={props.kind === "video" ? gt`Load video` : gt`Load images`}
          onPress={() => loadRemoteImages(props.hrefs)}
        />
        <Button
          size="compact"
          tone="text"
          label={host ? gt`Always load from ${{ host }}` : gt`Always load from these sites`}
          onPress={() => {
            allowRemoteImageHosts(hosts);
            loadRemoteImages(props.hrefs);
          }}
        />
      </View>
    </View>
  );
}
