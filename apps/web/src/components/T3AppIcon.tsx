import { sourceControlClients } from "@t3tools/client-runtime/source-control-clients";

import { sourceControlIcon } from "~/sourceControlPresentation";

// T3 Code for GitHub is upstream's app, so this fork shows GitHub's mark for it, not its own icon.
const GitHubMark = sourceControlIcon(sourceControlClients.get("github"));

export function T3AppIcon(props: { readonly className?: string }) {
  return <GitHubMark {...props} />;
}
