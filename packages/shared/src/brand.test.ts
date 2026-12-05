import { describe, expect, it } from "vite-plus/test";

import { hashContent } from "gt-i18n/internal";

import {
  rebrandConfig,
  rebrandText,
  rebrandValue,
  UNOFFICIAL_NOTICE,
  UPSTREAM_DISPLAY_NAME,
  UPSTREAM_SHORTHAND,
} from "./brand.ts";
import { mixedShorthandMessages, rebrandCatalog } from "./brandCatalog.ts";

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

  it("renames the app's shorthand in every listed phrase", () => {
    for (const phrase of UPSTREAM_SHORTHAND) {
      expect(rebrandText(`(${phrase.replace("{T3}", "T3")}s.)`)).toBe(
        `(${phrase.replace("{T3}", "V3 Studio")}s.)`,
      );
    }
    expect(rebrandText("This MCP client is not running inside a T3 thread.")).toBe(
      "This MCP client is not running inside a V3 Studio thread.",
    );
    expect(
      rebrandText("T3's browser is missing. Restart T3 to finish, then Restart T3 and retry."),
    ).toBe(
      "V3 Studio's browser is missing. Restart V3 Studio to finish, then Restart V3 Studio and retry.",
    );
    expect(rebrandText("Another T3 Code server is using this T3 home.")).toBe(
      "Another V3 Studio server is using this V3 Studio home.",
    );
  });

  it("keeps T3 Tools' services and code that only contains the shorthand", () => {
    for (const text of [
      "T3",
      "Sign in to T3 Connect.",
      "Link your T3 Chat account",
      "T3 Tools, Inc.",
      "T3 Account",
      "your T3 account",
      "The T3 relay client is required",
      "Call T3.workflow(…), or export what it returned.",
      "Add-Type -Name Power -Namespace T3 -PassThru",
      "T3-Head-Moved-At",
      "T3-Mode-Limit must be <runtimeMode>/<interactionMode>",
      "> [!T3-INSIGHT-",
      "const { workflow } = T3;",
      "VT3 thread",
      "X-T3 home",
      "X\u2011T3 thread",
      "ÄT3 home",
      "Cafe\u0301T3 thread",
      "9T3 server",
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

  it("renames the shorthand in translations of messages whose English names the app with it", () => {
    const sources = [
      "Create T3 threads",
      "T3 system footprint",
      "T3 could not ask for approval here.",
      "Resume agent-owned conversations as T3 threads.",
      "T3 Account",
    ];
    const translations = [
      "T3-Threads erstellen",
      "T3:s systemavtryck",
      "T3는 여기서 승인을 요청할 수 없습니다.",
      "Reprenez les conversations sous forme de fils T3.",
      "T3-Konto",
    ];
    const keys = sources.map((text) => hashContent(text as never, { $format: "MESSAGE_TREE" }));
    const renamed = rebrandCatalog(
      Object.fromEntries(keys.map((key, index) => [key, translations[index]])),
      Object.fromEntries(keys.map((key, index) => [key, sources[index]])),
    );
    expect(keys.map((key) => renamed[key])).toEqual([
      "V3-Studio-Threads erstellen",
      "V3 Studios systemavtryck",
      "V3 Studio는 여기서 승인을 요청할 수 없습니다.",
      "Reprenez les conversations sous forme de fils V3 Studio.",
      "T3-Konto",
    ]);
    const renamedKey = hashContent("Create V3 Studio threads" as never, {
      $format: "MESSAGE_TREE",
    });
    expect(renamed[renamedKey]).toBe("V3-Studio-Threads erstellen");
  });

  it("leaves a translation's T3 that names a kept name, or more often than its English the app", () => {
    const rebrand = (text: string, translation: string) => {
      const key = hashContent(text as never, { $format: "MESSAGE_TREE" });
      return rebrandCatalog({ [key]: translation }, { [key]: text })[key];
    };
    for (const translation of [
      "T3-Threads mit T3 Connect erstellen",
      "Skapa T3-trådar via T3 Connects tjänst",
      "T3-Threads mit T3-Head-Moved-At",
      "T3-Threads mit T3.workflow erstellen",
      "T3-Threads: -Namespace T3",
      "T3-Threads, const { workflow } = T3;",
      "T3-Threads mit T3 Studio",
    ]) {
      expect(rebrand("Create T3 threads", translation)).toBe(translation);
    }
    // Counted as written, and a kept name is never renamed however many phrases the English has.
    expect(rebrand("Create T3 threads", "Create T3 threads with T3.workflow")).toBe(
      "Create V3 Studio threads with T3.workflow",
    );
    expect(rebrand("Create T3 threads on the T3 server", "T3-Threads mit T3.workflow")).toBe(
      "T3-Threads mit T3.workflow",
    );
    // Nor in any form a translation writes it, even where the counts agree.
    expect(
      rebrand("Create T3 threads on the T3 server", "Skapa T3-trådar via T3 Connects tjänst"),
    ).toBe("Skapa T3-trådar via T3 Connects tjänst");
    expect(rebrand("Create T3 threads on the T3 server", "T3-Threads über T3-Connections")).toBe(
      "T3-Threads über T3-Connections",
    );
    for (const translation of [
      "T3-Threads über das T3-Relay erstellen",
      "T3-Threads über T3 CONNECT",
      "T3-Threads, const { workflow }=T3;",
      "Skapa T3-trådar via T3\u00a0Connects tjänst",
      "T3-Threads über T3\u2011Connect laufen",
      "T3-Threads über T3\u00adConnect laufen",
      "T3\u2011Threads mit dem Trailer T3\u2011Head\u2011Moved\u2011At",
      "T3\u2011Threads: T3\u2011Mode\u2011Limit",
      "T3\u2011Threads: [!T3\u2011INSIGHT\u2011",
      "T3-Threads: \u2011Namespace T3",
      "T3-Threads, const { workflow } = T3 ;",
    ]) {
      expect(rebrand("Create T3 threads on the T3 server", translation)).toBe(translation);
    }
    // Upstream's full name kept with a no-break space is neither counted nor renamed.
    expect(rebrand("Create T3 threads", "Create T3 threads; based on T3\u00a0Code")).toBe(
      "Create V3 Studio threads; based on T3\u00a0Code",
    );
    expect(rebrand("Create T3 threads", "T3-Threads, auf Basis von T3\u00a0Code")).toBe(
      "V3-Studio-Threads, auf Basis von T3\u00a0Code",
    );
    // A compound keeps the hyphen it is written with.
    expect(rebrand("Create T3 threads", "T3\u2011Threads erstellen")).toBe(
      "V3-Studio\u2011Threads erstellen",
    );
    // Upstream's full name, joined with any dash, is renamed on its own and isn't counted.
    expect(rebrand("Open T3 Code", "T3\u2011Code öffnen")).toBe("V3-Studio öffnen");
    expect(rebrand("Open T3 Code in this T3 home", "Öppna T3\u2011Code i detta T3\u2011hem")).toBe(
      "Öppna V3-Studio i detta V3-Studio\u2011hem",
    );
    // Upstream's full name, renamed on its own, isn't counted.
    expect(rebrand("Open T3 Code in this T3 home", "Öppna T3 Codes T3-hem")).toBe(
      "Öppna V3 Studios V3-Studio-hem",
    );
  });

  it("renames only listed phrases in a message that also keeps a T3, and lists it", () => {
    const sources = [
      "Restart the T3 server after calling T3.workflow().",
      "Restart the T3 server when the T3 relay client stops.",
      "Restart the T3 server, or sign in to T3 Connect.",
    ];
    const translations = [
      "Starte den T3-Server neu, nachdem T3.workflow() aufgerufen wurde.",
      "Starte den T3-Server neu, wenn der T3-Relay-Client stoppt.",
      "Starte den T3-Server neu oder melde dich bei T3 Connect an.",
    ];
    const keys = sources.map((text) => hashContent(text as never, { $format: "MESSAGE_TREE" }));
    const english = Object.fromEntries(keys.map((key, index) => [key, sources[index]]));
    const renamed = rebrandCatalog(
      Object.fromEntries(keys.map((key, index) => [key, translations[index]])),
      english,
    );
    expect(keys.map((key) => renamed[key])).toEqual(translations);
    const untranslated = "Restart the T3 server, or sign in to T3 Connect.";
    const untranslatedKey = hashContent(untranslated as never, { $format: "MESSAGE_TREE" });
    const catalog = { [untranslatedKey]: untranslated };
    expect(rebrandCatalog(catalog, catalog)[untranslatedKey]).toBe(
      "Restart the V3 Studio server, or sign in to T3 Connect.",
    );
    expect(mixedShorthandMessages({ ...english, a: "Create T3 threads", b: "T3 Connect" })).toEqual(
      keys,
    );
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
