const { precomputeMessages, lowerTaggedTemplates } = require("@generaltranslation/compiler/babel");
const rebrand = require("./babelRebrand.js");

module.exports = function (api) {
  api.cache(true);
  return {
    // GT's plugins run before the preset's compiler. The first hashes each message at build time,
    // which Hermes is slow to do on a phone. The second turns tagged templates into calls: React
    // Compiler skips a component that holds a tagged template with a value in it. The third renames
    // the product once the program is hashed.
    plugins: [precomputeMessages, lowerTaggedTemplates, rebrand],
    presets: [["babel-preset-expo", { unstable_transformImportMeta: true }]],
  };
};
