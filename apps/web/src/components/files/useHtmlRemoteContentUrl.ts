import type { EnvironmentId } from "@t3tools/contracts";
import { htmlRemoteContentUrl } from "@t3tools/shared/htmlRender";
import { useEffect, useEffectEvent, useState } from "react";

import { assetEnvironment } from "~/state/assets";
import { useAtomCommand } from "~/state/use-atom-command";

export interface HtmlRemoteContentUrl {
  /** The page and document key the URL was signed for, so a caller never shows another page's. */
  readonly page: string;
  readonly documentKey: string;
  /** The served URL that was signed, and the URL that loads it with remote content allowed. */
  readonly for: string;
  readonly src: string;
}

/**
 * While `wanted`, asks the environment that served an HTML page for the URL that lets the page
 * load remote content. A page knows its own URL, so only the server can grant this. A new served
 * URL (a renewal or a new revision) needs a new grant; the last one stays until it arrives.
 */
export function useHtmlRemoteContentUrl(input: {
  readonly environmentId: EnvironmentId | undefined;
  readonly url: string | null;
  readonly wanted: boolean;
  readonly page: string;
  readonly documentKey: string;
  readonly onFailure: () => void;
}): HtmlRemoteContentUrl | null {
  const run = useAtomCommand(assetEnvironment.htmlRemoteContentKey, { reportFailure: false });
  const [granted, setGranted] = useState<HtmlRemoteContentUrl | null>(null);
  const current = granted !== null && granted.page === input.page ? granted : null;
  const { environmentId, url, wanted, page, documentKey } = input;
  const grantedFor = current?.for ?? null;
  const request = useEffectEvent((environmentId: EnvironmentId, url: string) =>
    run({ environmentId, input: { url } }),
  );
  const fail = useEffectEvent(() => input.onFailure());
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- fetches the server's grant for the URL the page shows now, and drops a reply for a URL it no longer shows
  useEffect(() => {
    if (!wanted || url === null || environmentId === undefined || grantedFor === url) return;
    let cancelled = false;
    void request(environmentId, url)
      .then((result) => {
        if (cancelled) return;
        if (result._tag === "Failure") return fail();
        setGranted({
          page,
          documentKey,
          for: url,
          src: htmlRemoteContentUrl(url, result.value.key),
        });
      })
      .catch(() => {
        if (!cancelled) fail();
      });
    return () => {
      cancelled = true;
    };
  }, [wanted, url, environmentId, grantedFor, page, documentKey]);
  return wanted ? current : null;
}
