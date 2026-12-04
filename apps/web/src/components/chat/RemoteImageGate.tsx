import { remoteImageAllowed, remoteImageHost } from "@t3tools/shared/favicon";
import { T, useGT, Var } from "gt-react";
import { ImageIcon } from "lucide-react";
import { useReducer, type MouseEvent, type ReactNode } from "react";

import { getClientSettings, updateClientSettings, useClientSettings } from "~/hooks/useSettings";

import { Button } from "../ui/button";

// Images the user loaded, so a remounted message keeps showing them.
const loadedRemoteImages = new Set<string>();

/** Whether the gate would show `src` now, for views that load an image outside a gate. */
export function remoteImageMayLoad(src: string): boolean {
  return remoteImageAllowed(src, getClientSettings()) || loadedRemoteImages.has(src);
}

/**
 * Holds back a Markdown image, video or audio clip from another site until the user loads it,
 * so the site does not learn when the user reads the message. Settings can load them all.
 */
export function RemoteImageGate(props: {
  readonly src: string;
  readonly alt: string;
  readonly copyMarkdown?: string | undefined;
  readonly children: ReactNode;
}) {
  const gt = useGT();
  const host = remoteImageHost(props.src);
  const allowed = useClientSettings((settings) => remoteImageAllowed(props.src, settings));
  // The set decides, so a gate reused for another image does not carry over this one's load.
  const [, rerender] = useReducer((count: number) => count + 1, 0);
  if (host === null || allowed || loadedRemoteImages.has(props.src)) return props.children;
  // A linked image puts the gate inside the link, whose handler must not see these clicks.
  const load = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    loadedRemoteImages.add(props.src);
    rerender();
  };
  const alwaysLoad = (event: MouseEvent) => {
    const allowedHosts = getClientSettings().remoteImageAllowedHosts;
    if (!allowedHosts.includes(host)) {
      void updateClientSettings({ remoteImageAllowedHosts: [...allowedHosts, host] });
    }
    load(event);
  };
  return (
    <span
      data-markdown-copy={props.copyMarkdown}
      className="inline-flex! max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-md border border-border/40 bg-muted/40 px-2 py-1 text-xs text-muted-foreground"
    >
      <ImageIcon aria-hidden className="size-3.5 shrink-0" />
      <span className="min-w-0 truncate">
        {props.alt ? (
          <T>
            <Var>{props.alt}</Var> from <Var>{host}</Var>
          </T>
        ) : (
          <T>
            Image from <Var>{host}</Var>
          </T>
        )}
      </span>
      <span className="inline-flex gap-1">
        <Button
          size="xs"
          variant="outline"
          aria-label={gt`Load image from ${{ host }}`}
          onClick={load}
        >
          <T>Load</T>
        </Button>
        <Button size="xs" variant="ghost" onClick={alwaysLoad}>
          <T>Always load from this site</T>
        </Button>
      </span>
    </span>
  );
}
