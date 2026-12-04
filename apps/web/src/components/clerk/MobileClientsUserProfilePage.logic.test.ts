import type { RelayClientDeviceRecord } from "@t3tools/contracts/relay";
import { rebrandText } from "@t3tools/shared/brand";
import { describe, expect, it } from "vite-plus/test";

import {
  mobileClientPlatformLabel,
  mobileClientUpdatedAtLabel,
} from "./MobileClientsUserProfilePage.logic";

describe("mobileClientPlatformLabel", () => {
  it("keeps T3 Code's name for its phone app through the build's rename", () => {
    const device = {
      platform: "ios",
      iosMajorVersion: 18,
      appVersion: "1.4.2",
    } as RelayClientDeviceRecord;
    expect(rebrandText(mobileClientPlatformLabel(device))).toBe("iOS 18 · T3\u00a0Code 1.4.2");
  });
});

describe("mobileClientUpdatedAtLabel", () => {
  it("formats the date in the given formatting locale", () => {
    const updatedAt = "2026-11-03T15:05:00Z";
    const label = (locale: string) =>
      `Updated ${new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(updatedAt))}`;

    expect(mobileClientUpdatedAtLabel(updatedAt, "de", "locale")).toBe(label("de"));
    expect(mobileClientUpdatedAtLabel(updatedAt, "ja", "locale")).toBe(label("ja"));
  });

  it("follows the Time format setting", () => {
    const afternoon = new Date(2026, 10, 3, 15, 5).toISOString();
    expect(mobileClientUpdatedAtLabel(afternoon, "en-US", "24-hour")).toContain("15:05");
    expect(mobileClientUpdatedAtLabel(afternoon, "de", "12-hour")).toMatch(/3:05\s?PM/);
  });
});
