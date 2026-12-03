import * as Schema from "effect/Schema";

import {
  getLocalStorageItem,
  removeLocalStorageItem,
  setLocalStorageItem,
} from "../hooks/useLocalStorage";

// Clerk loads only on a device where the user started T3 Connect, so a build with Connect's
// config sends nothing to its account service for people who never use it.
const STARTED_KEY = "t3code:connect:started";
const SIGN_IN_PENDING_KEY = "t3code:connect:sign-in-pending";

function readFlag(key: string): boolean {
  try {
    return getLocalStorageItem(key, Schema.Boolean) === true;
  } catch {
    return false;
  }
}

function writeFlag(key: string, value: boolean): boolean {
  try {
    if (value) setLocalStorageItem(key, true, Schema.Boolean);
    else removeLocalStorageItem(key);
    return true;
  } catch {
    return false;
  }
}

// Read once, so whether Clerk is mounted holds for the life of the page.
const startedAtLoad = readFlag(STARTED_KEY);

export function isT3ConnectStarted(): boolean {
  return startedAtLoad;
}

/**
 * Remembers the choice and reloads into a page with Clerk, which then opens its sign-in. False
 * when storage can't keep the choice, so nothing reloads.
 */
export function startT3Connect(): boolean {
  if (!writeFlag(STARTED_KEY, true) || !writeFlag(SIGN_IN_PENDING_KEY, true)) {
    writeFlag(STARTED_KEY, false);
    return false;
  }
  window.location.reload();
  return true;
}

/** Whether `startT3Connect` asked for a sign-in; reading it clears the request. */
export function takePendingT3ConnectSignIn(): boolean {
  const pending = readFlag(SIGN_IN_PENDING_KEY);
  if (pending) writeFlag(SIGN_IN_PENDING_KEY, false);
  return pending;
}

/** Keeps Clerk loading at startup while an account is signed in, and only then. */
export function rememberT3ConnectSignIn(signedIn: boolean): void {
  writeFlag(STARTED_KEY, signedIn);
}
