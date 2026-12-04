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

  it("renames upstream's command where text names it", () => {
    expect(rebrandText("Run `t3 up`, or `t3`. Another t3 at ~/.local/bin/t3 runs first.")).toBe(
      "Run `v3studio up`, or `v3studio`. Another v3studio at ~/.local/bin/v3studio runs first.",
    );
    expect(rebrandText("npx t3@latest, t3.exe and t3.cmd")).toBe(
      "npx v3studio@latest, v3studio.exe and v3studio.cmd",
    );
    expect(
      rebrandText("on (t3 service protect). Could not install t3: denied. Another t3, which"),
    ).toBe(
      "on (v3studio service protect). Could not install v3studio: denied. Another v3studio, which",
    );
  });

  it("keeps ids, paths and words that only contain t3", () => {
    for (const text of [
      "t3",
      "t3.",
      "t3.json",
      "t3.codes",
      "t3code",
      "t3-thread://x",
      "refs/t3/a",
      "~/.t3",
      "@t3tools/shared",
      "{t3:1}",
      "t3=1",
      "fusermount3",
      "T3CODE_HOME",
      "f(t3)",
      "f(t3,x)",
      "For example, t3 or t3/ produces t3/add-search.",
      "remote tunnels limit t3 chat",
      `data:font/woff2;base64,${"AAAA/t3+".repeat(10)}`,
    ]) {
      expect(rebrandText(text)).toBe(text);
    }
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

  it("files a message that names the command under its renamed English's hash", () => {
    const command = "Run `t3 up` on the host.";
    const key = hashContent(command as never, { $format: "MESSAGE_TREE" });
    const renamed = rebrandCatalog({ [key]: "Führe `t3 up` aus." }, { [key]: command });
    const renamedKey = hashContent("Run `v3studio up` on the host." as never, {
      $format: "MESSAGE_TREE",
    });
    expect(renamed[key]).toBe("Führe `v3studio up` aus.");
    expect(renamed[renamedKey]).toBe("Führe `v3studio up` aus.");
  });

  it("renames the command where a translation joins it to the words around it", () => {
    const keys = ["a", "b", "c", "d", "e"];
    const translations = [
      "Der t3-Befehl ist nicht verfügbar.",
      "t3를 PATH에 추가할 수 없습니다",
      "然后使用你常用的选项重启 t3。",
      "Zum Beispiel ergibt t3 oder t3/ den Namen t3/add-search.",
      "t3-thread",
    ];
    const renamed = rebrandCatalog(
      Object.fromEntries(keys.map((key, index) => [key, translations[index]])),
      {},
    );
    expect(keys.map((key) => renamed[key])).toEqual([
      "Der v3studio-Befehl ist nicht verfügbar.",
      "v3studio를 PATH에 추가할 수 없습니다",
      "然后使用你常用的选项重启 v3studio。",
      "Zum Beispiel ergibt t3 oder t3/ den Namen t3/add-search.",
      "t3-thread",
    ]);
  });

  it("renames a bare t3 that is an element's child, under its renamed hash too", () => {
    const tree = ["Use ", { t: "code", i: 1, c: "t3" }, " from any terminal."];
    const key = hashContent(tree as never, { $format: "JSX" });
    const german = ["Verwende ", { t: "code", i: 1, c: "t3" }, " in jedem Terminal."];
    const renamed = rebrandCatalog({ [key]: german }, { [key]: tree });
    const renamedKey = hashContent(
      ["Use ", { t: "code", i: 1, c: "v3studio" }, " from any terminal."] as never,
      { $format: "JSX" },
    );
    expect(renamed[key]).toEqual([
      "Verwende ",
      { t: "code", i: 1, c: "v3studio" },
      " in jedem Terminal.",
    ]);
    expect(renamed[renamedKey]).toEqual(renamed[key]);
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
