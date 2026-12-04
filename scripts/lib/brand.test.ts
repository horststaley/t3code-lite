// @effect-diagnostics nodeBuiltinImport:off - The plugin reads catalogs with node:fs; the test sets them up the same way.
import * as NodeFS from "node:fs";
import * as NodeOS from "node:os";
import * as NodePath from "node:path";

import { afterEach, describe, expect, it } from "vite-plus/test";

import { rebrandPlugin } from "./brand.ts";

const directories: string[] = [];
afterEach(() => {
  for (const directory of directories.splice(0)) {
    NodeFS.rmSync(directory, { recursive: true, force: true });
  }
});

describe("rebrandPlugin", () => {
  const plugin = rebrandPlugin();

  it("renames the product in chunks and maps the result", () => {
    const result = plugin.renderChunk('const a = "T3 Code"; const b = "T3\u00a0Code";');
    expect(result?.code).toBe('const a = "V3 Studio"; const b = "T3\u00a0Code";');
    expect(JSON.parse(result?.map ?? "{}").mappings).not.toBe("");
    expect(plugin.renderChunk("const a = 1;")).toBeNull();
  });

  it("renames the product in the page shell", () => {
    expect(plugin.transformIndexHtml.handler("<title>T3 Code (Beta)</title>")).toBe(
      "<title>V3 Studio (Beta)</title>",
    );
  });

  it("rebrands locale catalogs and leaves English and other modules to the chunk pass", () => {
    const directory = NodeFS.mkdtempSync(NodePath.join(NodeOS.tmpdir(), "t3-rebrand-"));
    directories.push(directory);
    const translations = NodePath.join(directory, "i18n", "translations");
    NodeFS.mkdirSync(translations, { recursive: true });
    NodeFS.writeFileSync(NodePath.join(translations, "en.json"), '{"a":"Open T3 Code"}');

    const german = plugin.transform(
      '{"a":"T3 Code öffnen"}',
      NodePath.join(translations, "de.json"),
    );
    expect(german?.moduleType).toBe("json");
    expect(JSON.parse(german?.code ?? "{}").a).toBe("V3 Studio öffnen");
    expect(plugin.transform('{"a":"Open T3 Code"}', NodePath.join(translations, "en.json"))).toBe(
      null,
    );
    expect(plugin.transform('export const a = "T3 Code";', "/src/a.ts")).toBeNull();
  });
});
