import { rebrandText } from "@t3tools/shared/brand";
import { describe, expect, it } from "vite-plus/test";

import { codexAuthCallbackPage } from "./CodexAuthCallbackPage.ts";

describe("codexAuthCallbackPage", () => {
  it("names the product in a form the build's rename reaches", () => {
    const page = rebrandText(codexAuthCallbackPage(true, undefined, "nonce"));
    expect(page).toContain('<div class="brand"><strong>V3 Studio</strong></div>');
    expect(page).not.toMatch(/\bT3\b/);
  });
});
