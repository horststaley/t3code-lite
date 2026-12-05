import { CLI_RELEASES_PAGE_URL } from "@t3tools/shared/cliRelease";
import { T } from "gt-react";
import { ExternalLinkIcon } from "lucide-react";

import { InlineButton } from "../ui/button";
import { SettingsRow } from "./settingsLayout";
import { useSearchableSetting } from "./settingsSearch";

/**
 * The fork's releases carry an Android APK, outside Google Play, once the repository has its
 * Android signing key, and no iPhone build. Upstream's App Store and Google Play listings install
 * T3 Code's own app, so the row doesn't link them.
 */
export function MobileAppSettingsRow() {
  const searchableSetting = useSearchableSetting();
  return (
    <SettingsRow
      {...searchableSetting("mobile-app")}
      description={
        <>
          <T>
            The Android app comes as an APK with this fork&apos;s releases once the fork has its
            Android signing key. Until then, and for iPhone, build the app from source.
          </T>{" "}
          <InlineButton
            render={<a href={CLI_RELEASES_PAGE_URL} target="_blank" rel="noreferrer noopener" />}
          >
            <T>Releases</T>
            <ExternalLinkIcon aria-hidden className="size-3" />
          </InlineButton>
        </>
      }
    />
  );
}
