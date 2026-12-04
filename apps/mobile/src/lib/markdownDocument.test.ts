import { describe, expect, it } from "vite-plus/test";

import { ENRICHED_INLINE_FILE_LINK_REGEX } from "./enrichedLinkPresentation";
import {
  heldBackVideoSource,
  hrefsStillInMarkdown,
  markdownWithHeldBackVideos,
  markdownForNativeRendering,
  markdownWithFileEmbeds,
  markdownWithTextDirection,
  parseMarkdownDocument,
} from "./markdownDocument";

const BOM = "\uFEFF";
const render = (markdown: string) =>
  markdownForNativeRendering(markdown, ENRICHED_INLINE_FILE_LINK_REGEX);
const embed = (markdown: string) =>
  markdownWithFileEmbeds(markdown, (href) => (href.endsWith(".pdf") ? "report.pdf" : null))
    .markdown;

describe("a leading byte-order mark", () => {
  it.each([
    ["HTML links", render, 'Hello <a href="https://example.com">world</a>!'],
    ["HTML link labels", render, '<a href="https://example.com">a[b]</a>'],
    ["HTML links after a bang", render, '!<a href="https://example.com">world</a>'],
    ["inline file links", render, "See `src/app.ts` now"],
    ["prose file paths", render, "See /tmp/notes.md"],
    ["table breaks", render, "Intro\n| a | b |\n| - | - |\n| 1 | 2 |"],
    ["Windows path destinations", render, "Open [app](C:\\work\\app.ts) now"],
    ["angled Windows path destinations", render, "Open [app](<C:\\work\\app.ts>) now"],
    ["image paragraphs", render, "Caption\n![shot](https://example.com/a.png)"],
    ["file embeds", embed, "See ![doc](files/report.pdf) now"],
    ["CJK-bounded autolinks", render, "参考链接：https://example.com/a"],
    ["text direction", markdownWithTextDirection, "Hello مرحبا بالعالم كيف حالك\n\nOK مرحبا بكم"],
  ])("leaves %s where they are", (_name, transform, markdown) => {
    expect(transform(markdown)).not.toBe(markdown);
    expect(transform(`${BOM}${markdown}`)).toBe(`${BOM}${transform(markdown)}`);
  });

  it("is kept when the rewrite ends in a second table-break pass", () => {
    const markdown = "Intro text\n| a | c |\n|---|---|\n| `./a\\|b.ts` | b |";
    const rendered = render(markdown);
    expect(rendered).toContain("Intro text\n\n| a | c |");
    const table = parseMarkdownDocument(rendered).children[1];
    expect(table?.type === "table" && table.children[1]?.children).toMatchObject([
      { children: [{ type: "link", url: "./a|b.ts", children: [{ value: "./a|b.ts" }] }] },
      { children: [{ type: "text", value: "b" }] },
    ]);
    expect(render(`${BOM}${markdown}`)).toBe(`${BOM}${rendered}`);
  });
});

describe("bare URLs next to CJK text", () => {
  it.each([
    [
      "参考链接：https://github.com/pingdotgg/t3code",
      "参考链接：<https://github.com/pingdotgg/t3code>",
    ],
    ["（https://github.com/pingdotgg/t3code）", "（<https://github.com/pingdotgg/t3code>）"],
    [
      "详见 https://github.com/pingdotgg/t3code，这里有说明",
      "详见 <https://github.com/pingdotgg/t3code>，这里有说明",
    ],
    ["见https://example.com/a?b=1。", "见<https://example.com/a?b=1>。"],
    [
      "**https://example.com**，和 https://a.com，https://b.com",
      "**https://example.com**，和 <https://a.com>，<https://b.com>",
    ],
    [
      "| 链接 |\n| - |\n| 见：https://example.com |",
      "| 链接 |\n| - |\n| 见：<https://example.com> |",
    ],
  ])("are wrapped for the native renderer: %s", (markdown, expected) => {
    expect(render(markdown)).toBe(expected);
  });

  it.each([
    "Control: see https://github.com/pingdotgg/t3code here",
    "中文 https://example.com 中文",
    "参考：<https://example.com>",
    "参考：[link](https://example.com)",
    "参考：`https://example.com`",
    "参考：www.example.com",
    "$参考：https://example.com$",
    "$$\n参考：https://example.com\n$$",
    "| 价格 |\n| - |\n| $参考：https://example.com$ |",
    "\\(\\text{参考：https://example.com } + x\\)",
    "\\[\\text{参考：https://example.com } + x\\]",
    "\\[\n\\text{参考：https://example.com } + x\n\\]",
  ])("are left alone when md4c already decides them: %s", (markdown) => {
    expect(render(markdown)).toBe(markdown);
  });
});

describe("hrefsStillInMarkdown", () => {
  it("finds destinations written with entities or backslash escapes, and drops ones that left", () => {
    const markdown =
      "![a](https://t.example/a?x=1&amp;y=2) ![b](https://t.example/b\\_c.png) ![d](https://t.example/d.png)";
    expect(
      hrefsStillInMarkdown(markdown, [
        "https://t.example/a?x=1&y=2",
        "https://t.example/b_c.png",
        "https://t.example/d.png",
        "https://t.example/gone.png",
      ]),
    ).toEqual([
      "https://t.example/a?x=1&y=2",
      "https://t.example/b_c.png",
      "https://t.example/d.png",
    ]);
  });
});

describe("markdownWithHeldBackVideos", () => {
  const mayLoad = (href: string) => !href.startsWith("https://tracker.example/");

  it("makes held-back sources inert wherever the tag sits, and names the nested ones", () => {
    const markdown = [
      '<video src="https://tracker.example/root.mp4"></video>',
      "",
      "- Watch this:",
      "  <video src='https://tracker.example/list.mp4?a=1&amp;b=2'></video>",
      "",
      '> <video src="https://tracker.example/quote.mp4"></video>',
      "",
      '<video src="https://allowed.example/ok.mp4"></video>',
      "",
      "```html",
      '<video src="https://tracker.example/code.mp4"></video>',
      "```",
    ].join("\n");
    const result = markdownWithHeldBackVideos(markdown, mayLoad);

    expect(result.markdown).not.toMatch(/src=["']https:\/\/tracker\.example\/(root|list|quote)/);
    expect(result.markdown).toContain('src="https://allowed.example/ok.mp4"');
    expect(result.markdown).toContain('<video src="https://tracker.example/code.mp4"></video>');
    expect(result.nested).toEqual(["https://tracker.example/list.mp4?a=1&b=2"]);
    const sources = [...result.markdown.matchAll(/src="([^"]*)"/g)].map((match) =>
      heldBackVideoSource(match[1]!),
    );
    expect(sources).toEqual([
      "https://tracker.example/root.mp4",
      "https://tracker.example/list.mp4?a=1&b=2",
      "https://tracker.example/quote.mp4",
      null,
      null,
    ]);
  });

  it("leaves Markdown without held-back videos as it is", () => {
    const markdown = '<video src="https://allowed.example/ok.mp4"></video>\n\ntext';
    expect(markdownWithHeldBackVideos(markdown, mayLoad)).toEqual({ markdown, nested: [] });
    expect(heldBackVideoSource("https://allowed.example/ok.mp4")).toBeNull();
  });
});
