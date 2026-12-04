// @effect-diagnostics nodeBuiltinImport:off - loads Babel and the plugin the way babel.config.js does.
import * as NodeModule from "node:module";
import { expect, it } from "vite-plus/test";

const requireHere = NodeModule.createRequire(__filename);
const babel: {
  transformSync: (code: string, options: Record<string, unknown>) => { code?: string } | null;
} = requireHere("@babel/core");
const rebrand: unknown = requireHere("./babelRebrand.js");

const transform = (code: string) =>
  babel.transformSync(code, {
    babelrc: false,
    configFile: false,
    filename: "sample.tsx",
    parserOpts: { plugins: ["jsx", "typescript"] },
    plugins: [rebrand],
  })?.code ?? "";

it("renames the product in strings, templates and JSX text", () => {
  const out = transform(
    'const a = "Open T3 Code"; const b = `T3 Code ${a}`; const c = <T>Welcome to T3 Code</T>;',
  );
  expect(out).toContain('"Open V3 Studio"');
  expect(out).toContain("`V3 Studio ${a}`");
  expect(out).toContain("Welcome to V3 Studio");
  expect(out).not.toContain("T3 Code");
});

it("keeps upstream's name where it is written with a no-break space", () => {
  expect(transform('const a = "T3\\u00a0Code";')).toContain("T3\\u00a0Code");
});
