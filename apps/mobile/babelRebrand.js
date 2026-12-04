// Puts the fork's name wherever upstream's shows, and its command wherever text names `t3`: the
// same swaps packages/shared/src/brand.ts makes in the web, desktop and server bundles, written out
// here because Babel loads plain CommonJS (babelRebrand.test.ts checks they match).
// Upstream's name stays only where it is written with a no-break space (`T3\u00a0Code`).
const UPSTREAM_NAME = /T3\x20Code/g;
const PRODUCT_NAME = "V3 Studio";
const UPSTREAM_COMMAND = /(?<=^|[\s`'"/\\(])t3(?=(?:\.(?:exe|cmd))?(?:$|[\s`'"@]|[.,:;!?](?!\w)))/g;
const ENCODED = /^(?:data:[^,]*,)?[\w+/=-]{64,}$/;
const BARE_ID = /^t3[.,:;!?]?$/;
const NOT_COMMAND = /(?<![\w./-])t3\/[\w-]|\bt3 chat\b/i;
const CLI_NAME = "v3studio";

// A bare `t3` names an id, except as JSX text, where it is the command shown.
const rename = (value, jsxText = false) => {
  const named = value.replace(UPSTREAM_NAME, PRODUCT_NAME);
  if ((BARE_ID.test(named) && !jsxText) || ENCODED.test(named) || NOT_COMMAND.test(named)) {
    return named;
  }
  return named.replace(UPSTREAM_COMMAND, CLI_NAME);
};

module.exports = function rebrand({ types }) {
  const visitor = {
    StringLiteral(path) {
      const renamed = rename(path.node.value);
      if (renamed !== path.node.value) path.replaceWith(types.stringLiteral(renamed));
    },
    // Renamed from the cooked text, so an escape such as `\t3` (a tab, then 3) is never read as `t3`.
    TemplateElement(path) {
      const { cooked } = path.node.value;
      if (cooked == null) return;
      const renamed = rename(cooked);
      if (renamed === cooked) return;
      const raw = renamed.replace(/\\|`|\$\{/g, (match) => `\\${match}`);
      path.node.value = { raw, cooked: renamed };
    },
    JSXText(path) {
      const renamed = rename(path.node.value, true);
      if (renamed !== path.node.value) path.replaceWith(types.jsxText(renamed));
    },
  };
  return {
    name: "t3code-rebrand",
    visitor: {
      // On exit, once GT has hashed each message from its original English.
      Program: { exit: (path) => path.traverse(visitor) },
    },
  };
};

module.exports.swaps = {
  UPSTREAM_NAME,
  PRODUCT_NAME,
  UPSTREAM_COMMAND,
  ENCODED,
  BARE_ID,
  NOT_COMMAND,
  CLI_NAME,
};
