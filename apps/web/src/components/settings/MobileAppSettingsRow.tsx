import { useGT } from "gt-react";

import { SettingsRow } from "./settingsLayout";
import { useSearchableSetting } from "./settingsSearch";

/**
 * The fork has no phone app builds yet; upstream's App Store and Google Play listings install
 * T3 Code's own app, so the row says so instead of linking them.
 */
export function MobileAppSettingsRow() {
  const searchableSetting = useSearchableSetting();
  const gt = useGT();
  return (
    <SettingsRow
      {...searchableSetting("mobile-app")}
      description={gt`There are no phone app builds of T3 Code yet.`}
    />
  );
}
