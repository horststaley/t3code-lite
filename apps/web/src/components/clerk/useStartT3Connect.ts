import { useGT } from "gt-react";

import { startT3Connect } from "../../cloud/connectStart";
import { toastManager } from "../ui/toast";

/** Starts T3 Connect, or says why it can't: the choice must survive the reload that loads Clerk. */
export function useStartT3Connect(): () => void {
  const gt = useGT();
  return () => {
    if (startT3Connect()) return;
    toastManager.add({
      type: "error",
      title: gt`Local storage is unavailable or full. Try again after freeing space or allowing storage.`,
    });
  };
}
