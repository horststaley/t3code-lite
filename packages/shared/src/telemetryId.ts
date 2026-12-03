import { sha256 } from "@noble/hashes/sha2";
import * as Hex from "effect/encoding/Hex";

/**
 * Lowercase hex SHA-256 of an identifier. The relay hashes an account and device into Android
 * push payloads with it, so a phone can drop pushes for an account it no longer holds; the app
 * computes the same value on the device. Nothing uses it for telemetry any more.
 */
export const hashTelemetryId = (value: string): string =>
  Hex.encode(sha256(new TextEncoder().encode(value)));
