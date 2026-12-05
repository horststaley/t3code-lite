import { describe, expect, it, vi } from "vite-plus/test";
import "~/index.css";

import { render, stubGlobal } from "../../../test/render";
import { AutomaticUpdateChecksRow } from "./AutomaticUpdateChecksRow";

const stubBridge = (
  getAutomaticUpdateChecks: () => boolean,
  setAutomaticUpdateChecks: (enabled: boolean) => Promise<void>,
) =>
  stubGlobal("desktopBridge", {
    getAutomaticUpdateChecks,
    setAutomaticUpdateChecks,
    getLocalEnvironmentEnabled: () => true,
    getLocalEnvironmentBootstraps: () => [],
  });

const checkbox = (screen: Awaited<ReturnType<typeof render>>) =>
  screen.getByRole("switch", { name: "Check for updates automatically" });

describe("AutomaticUpdateChecksRow", () => {
  it("shows the saved setting, says what turning it off costs, and saves a change", async () => {
    const setAutomaticUpdateChecks = vi.fn(async (_enabled: boolean) => {});
    using _bridge = stubBridge(() => false, setAutomaticUpdateChecks);
    await using screen = await render(<AutomaticUpdateChecksRow unavailable={false} />);

    await expect.element(checkbox(screen)).not.toBeChecked();
    await expect
      .element(screen.getByText(/no notice of new versions or security fixes/))
      .toBeVisible();

    await checkbox(screen).click();
    expect(setAutomaticUpdateChecks).toHaveBeenCalledExactlyOnceWith(true);
    await expect.element(checkbox(screen)).toBeChecked();
  });

  it("keeps the switch where it was and shows why when saving fails", async () => {
    using _bridge = stubBridge(
      () => true,
      vi.fn(async () => {
        throw new Error("Could not write the settings file.");
      }),
    );
    await using screen = await render(<AutomaticUpdateChecksRow unavailable={false} />);

    await expect.element(checkbox(screen)).toBeChecked();
    await checkbox(screen).click();
    await expect.element(screen.getByText("Could not write the settings file.")).toBeVisible();
    await expect.element(checkbox(screen)).toBeChecked();
  });

  it("can't be changed while the updater is off", async () => {
    using _bridge = stubBridge(
      () => false,
      vi.fn(async () => {}),
    );
    await using screen = await render(<AutomaticUpdateChecksRow unavailable />);

    await expect.element(checkbox(screen)).toBeDisabled();
  });
});
