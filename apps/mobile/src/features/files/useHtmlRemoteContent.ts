import { useAtomValue } from "@effect/atom-react";
import type { EnvironmentId } from "@t3tools/contracts";
import { htmlRemoteContentUrl } from "@t3tools/shared/htmlRender";
import { useGT } from "gt-react-native";
import { useState } from "react";

import * as Dialog from "../../components/ui/Dialog";
import { assetEnvironment } from "../../state/assets";
import { useAtomCommand } from "../../state/use-atom-command";

/**
 * Served HTML pages may load only inline content and the server's own files. On request this
 * asks the server that served `uri` to sign a URL that lets the page load remote content too;
 * a page knows its own URL, so only the server can grant this. `renew` supplies a fresh URL to
 * try once when the server refuses an expired one.
 */
export function useHtmlRemoteContent(input: {
  readonly environmentId: EnvironmentId | null | undefined;
  readonly uri: string | null;
  readonly renew?: (() => Promise<string | null>) | undefined;
}) {
  const gt = useGT();
  const run = useAtomCommand(assetEnvironment.htmlRemoteContentKey, { reportFailure: false });
  const permitted = useAtomValue(
    assetEnvironment.htmlRemoteContentKey.permissionAtom(input.environmentId ?? null),
  );
  // A renewal can replace the caller's `uri`, so the grant holds for the old URL and the new one.
  const [granted, setGranted] = useState<{
    readonly for: readonly string[];
    readonly src: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const { environmentId, uri } = input;
  const current =
    granted !== null && uri !== null && granted.for.includes(uri) ? granted.src : null;
  const signed = async (environmentId: EnvironmentId, served: string) => {
    const result = await run({ environmentId, input: { url: served } });
    return result._tag === "Success" ? htmlRemoteContentUrl(served, result.value.key) : null;
  };
  const load = () => {
    if (!environmentId || uri === null || loading) return;
    setLoading(true);
    void (async () => {
      const first = await signed(environmentId, uri);
      if (first !== null) return { for: [uri], src: first };
      if (input.renew === undefined) return null;
      const fresh = await input.renew();
      const src = fresh === null ? null : await signed(environmentId, fresh);
      return fresh === null || src === null ? null : { for: [uri, fresh], src };
    })()
      .catch(() => null)
      .then((grant) => {
        setLoading(false);
        if (grant === null) {
          Dialog.alert(
            gt`Could not load remote content`,
            gt`The server did not allow this page to load remote content. Try again later.`,
          );
          return;
        }
        setGranted(grant);
      });
  };
  return {
    /** The URL to show: the signed one once the user asked, otherwise `uri`. */
    uri: current ?? uri,
    /** Whether the button belongs on screen: a page the server serves and has not yet granted. */
    available:
      Boolean(environmentId) &&
      permitted &&
      uri !== null &&
      /^https?:/i.test(uri) &&
      current === null,
    loading,
    load,
  };
}
