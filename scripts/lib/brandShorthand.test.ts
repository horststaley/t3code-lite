// @effect-diagnostics nodeBuiltinImport:off - Reads the shipped source the way the build does, outside any Effect runtime.
import * as NodeFS from "node:fs";
import * as NodePath from "node:path";
import * as NodeURL from "node:url";

import { rebrandText } from "@t3tools/shared/brand";
import { mixedShorthandMessages } from "@t3tools/shared/brandCatalog";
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
  // Code the server writes into Pi's extension folder; its comments are never shown.
  "packages/provider-pi/src/server/mcpExtensionSource.ts",
]);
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
        const { text } = node;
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

it("finds no message naming the app by the shorthand beside a T3 that stays", () => {
  // Such a message's translations keep "T3" for the app too: it needs a decision from the owner.
  for (const app of ["web", "mobile", "desktop"]) {
    const english = NodeFS.readFileSync(
      NodePath.join(ROOT, `apps/${app}/src/i18n/translations/en.json`),
      "utf8",
    );
    expect(mixedShorthandMessages(JSON.parse(english))).toEqual([]);
  }
});

it("takes only whole kept names for kept", () => {
  expect("T3 Toolshed, T3 Chatty, T3 Tools, T3 Connect's".replaceAll(KEPT_NAME, "")).toBe(
    "T3 Toolshed, T3 Chatty, , 's",
  );
});
