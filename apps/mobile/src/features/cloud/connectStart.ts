import * as SecureStore from "expo-secure-store";

import { hasCloudBuildConfig } from "./publicConfig";

// Clerk loads only on a device where the user started T3 Connect, so a build with Connect's
// config sends nothing to its account service for people who never use it.
const STARTED_KEY = "t3code.connect.started";

function readStarted(): boolean {
  try {
    return SecureStore.getItem(STARTED_KEY) === "1";
  } catch {
    return false;
  }
}

let started = readStarted();
let signInPending = false;
const listeners = new Set<() => void>();

export function isT3ConnectStarted(): boolean {
  return started;
}

/** T3 Connect is in use on this device, so Clerk is loaded. */
export function hasCloudPublicConfig(): boolean {
  return hasCloudBuildConfig() && started;
}

export function subscribeT3ConnectStarted(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Loads Clerk for the rest of the session, then opens its sign-in. */
export function startT3Connect(): void {
  rememberT3ConnectSignIn(true);
  started = true;
  signInPending = true;
  for (const listener of listeners) listener();
}

/** Whether `startT3Connect` asked for a sign-in; reading it clears the request. */
export function takePendingT3ConnectSignIn(): boolean {
  const pending = signInPending;
  signInPending = false;
  return pending;
}

/** Keeps Clerk loading at launch while an account is signed in, and only then. */
export function rememberT3ConnectSignIn(signedIn: boolean): void {
  try {
    SecureStore.setItem(STARTED_KEY, signedIn ? "1" : "0");
  } catch {}
}
