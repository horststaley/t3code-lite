import { useGT } from "gt-react";
import { GlobeIcon } from "lucide-react";

import { Button } from "~/components/ui/button";
import { SharedTooltipTrigger } from "~/components/ui/shared-tooltip";

/** Reloads a served HTML page so it may load remote scripts, styles, fonts and images. */
export function LoadRemoteContentButton(props: {
  readonly className?: string;
  readonly onClick: () => void;
}) {
  const gt = useGT();
  return (
    <SharedTooltipTrigger
      render={
        <Button size="xs" variant="glass" className={props.className} onClick={props.onClick} />
      }
      label={gt`Remote scripts, styles, fonts and images are blocked. Loading them lets the sites that serve them see your IP address.`}
      side="top"
    >
      <GlobeIcon />
      {gt`Load remote content`}
    </SharedTooltipTrigger>
  );
}
