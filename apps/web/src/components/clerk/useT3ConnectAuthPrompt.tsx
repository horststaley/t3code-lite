import { useClerk } from "@clerk/react";

import { rememberT3ConnectSignIn } from "../../cloud/connectStart";
import { isElectron } from "../../env";
import { resolveClerkSignInProps } from "./authRedirect";
import { retryClerkLoad } from "./clerkLoadFailure";

export function useT3ConnectAuthPrompt() {
  const clerk = useClerk();
  const openAuthPrompt = () => {
    if (clerk.status === "error") {
      retryClerkLoad();
      return;
    }
    // A browser sign-in can redirect before Clerk reports the account, as after a sign-out on this
    // page, so the page it returns to must load Clerk.
    rememberT3ConnectSignIn(true);
    clerk.openSignIn(resolveClerkSignInProps(window.location.href, isElectron));
  };
  return { openAuthPrompt };
}
