import { describe, expect, it } from "vite-plus/test";

import { hashContent } from "gt-i18n/internal";

import {
  rebrandConfig,
  rebrandText,
  rebrandValue,
  UNOFFICIAL_NOTICE,
  UPSTREAM_DISPLAY_NAME,
} from "./brand.ts";
import { rebrandCatalog } from "./brandCatalog.ts";

describe("rebrandText", () => {
  it("renames the product and keeps the attribution", () => {
    expect(rebrandText("Welcome to T3 Code. T3 Code (Beta)")).toBe(
      "Welcome to V3 Studio. V3 Studio (Beta)",
    );
    expect(rebrandText(`Based on ${UPSTREAM_DISPLAY_NAME}`)).toBe("Based on T3\u00a0Code");
    expect(UNOFFICIAL_NOTICE).toContain("T3\u00a0Code");
    expect(rebrandText(UNOFFICIAL_NOTICE)).toBe(UNOFFICIAL_NOTICE);
  });

  it("renames every string in a nested value", () => {
    expect(rebrandValue({ name: "T3 Code", list: ["T3 Code Dev", 3, null], flag: true })).toEqual({
      name: "V3 Studio",
      list: ["V3 Studio Dev", 3, null],
      flag: true,
    });
  });
});

describe("rebrandCatalog", () => {
  const tree = [["organization"], " manages T3 Code updates."];
  const treeKey = hashContent(tree as never, { $format: "MESSAGE_TREE" });
  const text = "Open T3 Code";
  const textKey = hashContent(text as never, { $format: "MESSAGE_TREE" });
  const plainKey = hashContent("Done" as never, { $format: "MESSAGE_TREE" });
  const english = { [treeKey]: tree, [textKey]: text, [plainKey]: "Done" };
  const german = {
    [treeKey]: [["organization"], " verwaltet die Updates von T3 Code."],
    [textKey]: "T3 Code öffnen",
    [plainKey]: "Fertig",
  };

  it("renames translations and files them under the renamed English's hash too", () => {
    const renamed = rebrandCatalog(german, english);
    const renamedTreeKey = hashContent([["organization"], " manages V3 Studio updates."] as never, {
      $format: "MESSAGE_TREE",
    });
    const renamedTextKey = hashContent("Open V3 Studio" as never, { $format: "MESSAGE_TREE" });

    expect(renamed[treeKey]).toEqual([["organization"], " verwaltet die Updates von V3 Studio."]);
    expect(renamed[renamedTreeKey]).toEqual(renamed[treeKey]);
    expect(renamed[textKey]).toBe("V3 Studio öffnen");
    expect(renamed[renamedTextKey]).toBe("V3 Studio öffnen");
    expect(renamed[plainKey]).toBe("Fertig");
    expect(Object.keys(renamed)).toHaveLength(5);
  });

  it("renames the compound some translations write", () => {
    const renamed = rebrandCatalog({ [textKey]: "Den T3-Code-Server öffnen" }, english);
    expect(renamed[textKey]).toBe("Den V3-Studio-Server öffnen");
  });

  it("skips messages a locale has not translated", () => {
    expect(rebrandCatalog({}, english)).toEqual({});
  });
});

describe("rebrandConfig", () => {
  it("renames display strings but leaves absolute paths, which name the user's folders", () => {
    const config = rebrandConfig({
      productName: "T3 Code",
      description: "Permission for T3 Code to record audio.",
      afterPack: "/home/alice/T3 Code/t3code-lite/scripts/after-pack.ts",
      fpm: ["/home/alice/T3 Code/repo/bin=/usr/bin"],
      googleServicesFile: "C:\\Users\\alice\\T3 Code\\google-services.json",
      share: "\\\\server\\T3 Code\\cert.pfx",
    });
    expect(config).toEqual({
      productName: "V3 Studio",
      description: "Permission for V3 Studio to record audio.",
      afterPack: "/home/alice/T3 Code/t3code-lite/scripts/after-pack.ts",
      fpm: ["/home/alice/T3 Code/repo/bin=/usr/bin"],
      googleServicesFile: "C:\\Users\\alice\\T3 Code\\google-services.json",
      share: "\\\\server\\T3 Code\\cert.pfx",
    });
  });
});
