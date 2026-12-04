import { PRODUCT_NAME, UPSTREAM_DISPLAY_NAME } from "@t3tools/shared/brand";
import { useGT } from "gt-react";

import { SettingsRow } from "./settingsLayout";

/** Says up front that this build is not T3 Code and not from T3 Tools. */
export function useForkNotice(): string {
  const gt = useGT();
  return gt`${{ product: PRODUCT_NAME }} is an unofficial fork based on the ${{ upstream: UPSTREAM_DISPLAY_NAME }} source code. It is not affiliated with, endorsed by, or maintained by T3 Tools, Inc.`;
}

export function ForkNoticeSettingsRow() {
  const gt = useGT();
  return <SettingsRow title={gt`Unofficial fork`} description={useForkNotice()} />;
}
