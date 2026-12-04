// @effect-diagnostics nodeBuiltinImport:off - Bundler plugins run inside Vite and tsdown, outside any Effect runtime.
import * as NodeFS from "node:fs";
import * as NodePath from "node:path";

import { PRODUCT_NAME, rebrandText, UPSTREAM_NAME } from "@t3tools/shared/brand";
import { rebrandCatalog } from "@t3tools/shared/brandCatalog";
import { Rolldown } from "vite-plus/pack";

const TRANSLATION_CATALOG = /[\\/]i18n[\\/]translations[\\/]([\w-]+)\.json$/;

/**
 * Puts the fork's name in a bundle wherever upstream's shows. It runs after GT's compiler has
 * hashed each message, so translation catalogs keep their keys.
 */
export function rebrandPlugin() {
  return {
    name: "t3code:rebrand",
    enforce: "pre",
    transform(code: string, id: string) {
      const locale = TRANSLATION_CATALOG.exec(id)?.[1];
      if (locale === undefined || locale === "en") return null;
      const english = NodeFS.readFileSync(NodePath.join(NodePath.dirname(id), "en.json"), "utf8");
      return {
        code: JSON.stringify(rebrandCatalog(JSON.parse(code), JSON.parse(english))),
        moduleType: "json",
        map: null,
      };
    },
    renderChunk(code: string) {
      const renamed = new Rolldown.RolldownMagicString(code);
      renamed.replaceRegex(UPSTREAM_NAME, PRODUCT_NAME);
      if (!renamed.hasChanged()) return null;
      return { code: renamed.toString(), map: renamed.generateMap({ hires: true }).toString() };
    },
    transformIndexHtml: { order: "post", handler: rebrandText },
  } satisfies Rolldown.Plugin & {
    readonly enforce: "pre";
    readonly transformIndexHtml: { order: "post"; handler: (html: string) => string };
  };
}
