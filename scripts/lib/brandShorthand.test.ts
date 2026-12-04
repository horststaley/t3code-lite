// @effect-diagnostics nodeBuiltinImport:off - Reads the shipped source the way the build does, outside any Effect runtime.
import * as NodeFS from "node:fs";
import * as NodePath from "node:path";
import * as NodeURL from "node:url";

import { rebrandText, SHORTHAND } from "@t3tools/shared/brand";
import { mixedShorthandMessages, rebrandCatalog } from "@t3tools/shared/brandCatalog";
import ts from "typescript-legacy";
import { expect, it } from "vite-plus/test";

const ROOT = NodeURL.fileURLToPath(new URL("../..", import.meta.url));

const SHIPPED = [
  "apps/{server,web,desktop,mobile}/src/**/*.{ts,tsx,js,mjs}",
  "apps/desktop/gnome-extension/**/*.js",
  "packages/*/src/**/*.{ts,tsx,js,mjs}",
];
const NOT_SHIPPED = /\.test\.|\/test\/|\/__tests__\/|testkit|\/fixtures\//;
const UNCHECKED = new Set([
  // The swap itself, which spells the names it replaces.
  "packages/shared/src/brand.ts",
]);
// Code a string holds, which the server writes into Pi's extension folder: its strings reach the
// agent, its line comments never do.
const EMBEDDED_CODE = new Set(["packages/provider-pi/src/server/mcpExtensionSource.ts"]);
// Shipped as written, with no rename pass, so its text may not say "T3" for the app at all.
const NOT_RENAMED = "apps/desktop/gnome-extension/";

/** "T3" that stays after the build's rename, each a T3 Tools service or text code reads. */
const KEPT = [
  "T3 Connect",
  "T3 Chat",
  "T3 Tools",
  "T3 Account",
  "T3 account",
  "T3 relay",
  "T3.workflow",
  "T3.Env",
  "-Namespace T3",
  "T3-Head-Moved-At",
  "T3-Mode-Limit",
  "[!T3-INSIGHT-",
  "} = T3;",
  // A comment in the stylesheet the diff theme holds as a string; never shown.
  "T3 blue",
];
// Each kept name whole, so new text such as "T3 Toolshed" isn't taken for "T3 Tools".
const KEPT_NAME = new RegExp(
  KEPT.map(
    (kept) => kept.replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&") + (/\w$/.test(kept) ? "(?!\\w)" : ""),
  ).join("|"),
  "g",
);

function shippedStrings(): ReadonlyArray<{ readonly at: string; readonly text: string }> {
  const strings: Array<{ at: string; text: string }> = [];
  for (const path of NodeFS.globSync(SHIPPED, { cwd: ROOT })) {
    if (NOT_SHIPPED.test(path) || UNCHECKED.has(path)) continue;
    const source = NodeFS.readFileSync(NodePath.join(ROOT, path), "utf8");
    if (!source.includes("T3")) continue;
    const kind = path.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
    const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, kind);
    const visit = (node: ts.Node): void => {
      if (ts.isStringLiteral(node) || ts.isTemplateLiteralToken(node) || ts.isJsxText(node)) {
        const text = EMBEDDED_CODE.has(path)
          ? node.text.replaceAll(/^[ \t]*\/\/.*$/gm, "")
          : node.text;
        const line = file.getLineAndCharacterOfPosition(node.getStart()).line + 1;
        if (text.includes("T3")) strings.push({ at: `${path}:${line}`, text });
      }
      ts.forEachChild(node, visit);
    };
    visit(file);
  }
  return strings;
}

it("leaves no shorthand T3 in shipped text but T3 Tools' services and code", () => {
  const left = shippedStrings().flatMap(({ at, text }) => {
    // JSX and wrapped text break lines where a page shows a space; a no-break space stays.
    const built = at.startsWith(NOT_RENAMED) ? text : rebrandText(text);
    const renamed = built.replaceAll(/[ \t\r\n]+/g, " ");
    return /\bT3\b(?!\u00a0Code)/.test(renamed.replaceAll(KEPT_NAME, ""))
      ? [`${at}: ${renamed}`]
      : [];
  });
  expect(left).toEqual([]);
});

const CATALOGS = ["web", "mobile", "desktop"].map((app) =>
  NodePath.join(ROOT, `apps/${app}/src/i18n/translations`),
);
const readCatalog = (directory: string, file: string): Record<string, unknown> =>
  JSON.parse(NodeFS.readFileSync(NodePath.join(directory, file), "utf8"));
const stringsOf = (value: unknown): ReadonlyArray<string> =>
  typeof value === "string"
    ? [value]
    : value !== null && typeof value === "object"
      ? Object.values(value).flatMap(stringsOf)
      : [];

it("finds no message naming the app by the shorthand beside a T3 that stays", () => {
  // Such a message's translations keep "T3" for the app too: it needs a decision from the owner.
  for (const directory of CATALOGS) {
    expect(mixedShorthandMessages(readCatalog(directory, "en.json"))).toEqual([]);
  }
});

it("leaves no translation calling the app T3 where its English uses a listed phrase", () => {
  // The rename leaves a translation that says "T3" more often than its English names the app; it
  // needs a new translation or the owner's decision.
  const left = CATALOGS.flatMap((directory) => {
    const english = readCatalog(directory, "en.json");
    const mixed = new Set(mixedShorthandMessages(english));
    const named = Object.keys(english).filter(
      (key) =>
        !mixed.has(key) && stringsOf(english[key]).some((text) => text.search(SHORTHAND) !== -1),
    );
    return NodeFS.readdirSync(directory)
      .filter((file) => file !== "en.json")
      .flatMap((file) => {
        const catalog = readCatalog(directory, file);
        const renamed = rebrandCatalog(catalog, english);
        return named
          .filter(
            (key) => key in catalog && stringsOf(renamed[key]).some((text) => /\bT3\b/.test(text)),
          )
          .map((key) => `${directory}/${file}: ${key}`);
      });
  });
  expect(left).toEqual([]);
});

it("takes only whole kept names for kept", () => {
  expect("T3 Toolshed, T3 Chatty, T3 Tools, T3 Connect's".replaceAll(KEPT_NAME, "")).toBe(
    "T3 Toolshed, T3 Chatty, , 's",
  );
});
