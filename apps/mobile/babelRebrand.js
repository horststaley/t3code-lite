// Puts the fork's name wherever upstream's shows: the same swap scripts/lib/brand.ts makes in
// the web, desktop and server bundles, written out here because Babel loads plain CommonJS.
// Upstream's name stays only where it is written with a no-break space (`T3\u00a0Code`).
const UPSTREAM_NAME = /T3\x20Code/g;
const PRODUCT_NAME = "V3 Studio";

const rename = (value) => value.replace(UPSTREAM_NAME, PRODUCT_NAME);

module.exports = function rebrand({ types }) {
  const visitor = {
    StringLiteral(path) {
      const renamed = rename(path.node.value);
      if (renamed !== path.node.value) path.replaceWith(types.stringLiteral(renamed));
    },
    TemplateElement(path) {
      const { raw, cooked } = path.node.value;
      const renamed = rename(raw);
      if (renamed === raw) return;
      path.node.value = { raw: renamed, cooked: cooked == null ? cooked : rename(cooked) };
    },
    JSXText(path) {
      const renamed = rename(path.node.value);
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
