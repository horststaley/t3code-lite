// The review report for an upstream sync: what the sync adds that could send data somewhere, for a person to
// judge item by item. The checks in privacy-check.ts catch what was removed coming back; this shows what's new.
import {
  INVENTORY_PATH,
  NATIVE_MANIFEST,
  hostUses,
  hostsIn,
  isReservedHost,
  isShippedSource,
  lockfilePackages,
  workspaceManifests,
  type SourceTree,
} from "./privacy-check.ts";

export interface AddedLine {
  readonly path: string;
  readonly line: number;
  readonly text: string;
}

/** A path git wrote in C-style quotes, such as `"b/caf\303\251 \"x\".ts"`. */
function unquoteGitPath(quoted: string): string {
  const bytes: Array<number> = [];
  const escapes: Record<string, number> = { a: 7, b: 8, f: 12, n: 10, r: 13, t: 9, v: 11 };
  const encoder = new TextEncoder();
  for (let i = 1; i < quoted.length - 1; i++) {
    const char = quoted[i]!;
    if (char !== "\\") {
      bytes.push(...encoder.encode(char));
      continue;
    }
    const next = quoted[++i]!;
    const octal = /^[0-7]{3}/.exec(quoted.slice(i, i + 3))?.[0];
    if (octal !== undefined) {
      bytes.push(Number.parseInt(octal, 8));
      i += 2;
    } else bytes.push(escapes[next] ?? next.charCodeAt(0));
  }
  return new TextDecoder().decode(new Uint8Array(bytes));
}

/** The lines `git diff -U0` adds, with their line numbers in the new file. */
export function addedLines(diff: string): Array<AddedLine> {
  const added: Array<AddedLine> = [];
  let path: string | undefined;
  let line = 0;
  // A `+++` line is a file's header only before its first hunk: inside one, `+++ i;` is an added `++ i;`.
  let inHeader = false;
  for (const text of diff.split("\n")) {
    if (text.startsWith("diff --git ")) {
      inHeader = true;
      path = undefined;
    } else if (inHeader && text.startsWith("+++ ")) {
      // Git ends a name that has a space with a tab, and quotes one with special characters.
      const name = text.slice(4).replace(/\t$/, "");
      const unquoted = name.startsWith('"') ? unquoteGitPath(name) : name;
      path = unquoted === "/dev/null" ? undefined : unquoted.replace(/^b\//, "");
    } else if (text.startsWith("@@")) {
      inHeader = false;
      line = Number(/\+(\d+)/.exec(text)?.[1] ?? 0);
    } else if (text.startsWith("+") && path !== undefined) {
      added.push({ path, line, text: text.slice(1) });
      line++;
    }
  }
  return added;
}

const NETWORK_CALL =
  /\bfetch\(|\bnew (WebSocket|EventSource|XMLHttpRequest)\b|\bsendBeacon\(|\b(Node)?([Nn]et|[Tt]ls|[Hh]ttps?|[Hh]ttp2|[Dd]gram|[Dd]ns)\.(request|get|fetch|connect|createConnection|createSocket|resolve\w*|lookup)\(|\bnew (Node)?[Nn]et\.Socket\b|\bsession\.fetch\(|\bHttpClient(Request\.\w+\()?\b|\b\w*[Hh]ttpClient\.(get|post|put|patch|del|delete|head|options|execute)\(|\b(download|upload)Async\(|\bURLSession\b|\bHttpURLConnection\b|\bOkHttp|\breqwest::|\bcurl\s+-|\bInvoke-(WebRequest|RestMethod)\b/;
const TELEMETRY_WORD =
  /telemetry|analytics|tracking|\btracker|beacon|crash.?report|sentry|posthog|statsig|amplitude|mixpanel|segment\.io|otlp|opentelemetry|metrics?\b|\bingest\b|phone.?home|usage.?(data|event)|device.?id|install.?id|fingerprint/i;
const ENV_READ =
  /process\.env\??\.([A-Z][A-Z0-9_]+)|process\.env\[["']([A-Z][A-Z0-9_]+)["']\]|Config\.\w+\((?:[^"'()]*,\s*)?["']([A-Z][A-Z0-9_]+)["']|import\.meta\.env\??\.([A-Z][A-Z0-9_]+)|\b(?:env|environment|\w*Env)\??\.([A-Z][A-Z0-9_]+)|\b(?:env|environment|\w*Env)\[["']([A-Z][A-Z0-9_]+)["']\]|\bConfig\.\w+\(([A-Z][A-Z0-9_]+)\)|\b\w+\(["']([A-Z][A-Z0-9]*_[A-Z0-9_]+)["']/g;
// `const { A, B: b, C = "x" } = process.env`, and the same from import.meta.env or an `env` object.
const ENV_DESTRUCTURE =
  /\{([^{}]*)\}\s*=\s*(?:process\.env|import\.meta\.env|env|environment|\w*Env)\b/g;

/** The environment variables `text` reads. */
function envNames(text: string): Array<string> {
  return [
    ...Array.from(text.matchAll(ENV_READ), (match) => match.slice(1).find(Boolean)!),
    ...Array.from(text.matchAll(ENV_DESTRUCTURE), (match) => match[1]!).flatMap((names) =>
      names
        .split(",")
        .map((name) => name.trim().split(/[:=\s]/)[0]!)
        .filter((name) => /^[A-Z][A-Z0-9_]+$/.test(name)),
    ),
  ];
}

function allowedBuilds(workspace: string): Set<string> {
  const block = /^allowBuilds:\n((?: {2}.*\n|\s*#.*\n)*)/m.exec(workspace)?.[1] ?? "";
  return new Set(
    Array.from(
      block.matchAll(/^ {2}(?:'([^']+)'|"([^"]+)"|([^\s:'"]+)):\s*true\s*(#.*)?$/gm),
      (match) => match[1] ?? match[2] ?? match[3]!,
    ),
  );
}

function directDependencies(
  read: (path: string) => string | undefined,
  paths: ReadonlyArray<string>,
) {
  const names = new Map<string, string>();
  for (const path of workspaceManifests(paths, read("pnpm-workspace.yaml") ?? "")) {
    const manifest = JSON.parse(read(path) ?? "{}");
    for (const field of [
      "dependencies",
      "optionalDependencies",
      "peerDependencies",
      "devDependencies",
    ]) {
      for (const name of Object.keys(manifest[field] ?? {})) {
        if (!names.has(name)) names.set(name, `${path} ${field}`);
      }
    }
  }
  return names;
}

const clip = (text: string) => {
  const trimmed = text.trim();
  return trimmed.length > 160 ? `${trimmed.slice(0, 157)}...` : trimmed;
};

export interface ReportInput {
  readonly root: string;
  readonly since: string;
  readonly tree: SourceTree;
  readonly git: (args: ReadonlyArray<string>) => string;
}

export function syncReport({ since, tree, git: run }: ReportInput): string {
  // Paths as written, not octal-quoted, in every command below.
  const git = (args: ReadonlyArray<string>) => run(["-c", "core.quotePath=false", ...args]);
  const base = git(["rev-parse", "--verify", `${since}^{commit}`]).trim();
  const basePaths = git(["ls-tree", "-r", "-z", "--name-only", base]).split("\0").filter(Boolean);
  const baseFiles = new Set(basePaths);
  const readBase = (path: string) => {
    if (!baseFiles.has(path)) return undefined;
    const text = git(["show", `${base}:${path}`]);
    return text.includes("\0") ? undefined : text;
  };

  // Fixed prefixes: the reader below expects `b/`, whatever the user's diff.noprefix says.
  const diff = git([
    "diff",
    "-U0",
    "--no-color",
    "--no-ext-diff",
    "--no-renames",
    "--src-prefix=a/",
    "--dst-prefix=b/",
    base,
    "--",
  ]);
  // `git diff` leaves out files git doesn't track yet: every line of those is new.
  const untracked = git(["ls-files", "-z", "--others", "--exclude-standard"])
    .split("\0")
    .filter(Boolean);
  const added = [
    ...addedLines(diff),
    ...untracked.flatMap((path) =>
      (tree.read(path) ?? "").split("\n").map((text, index) => ({ path, line: index + 1, text })),
    ),
  ];
  const shippedAdded = added.filter((entry) => isShippedSource(entry.path));
  const out: Array<string> = [];
  const section = (title: string, intro: string, items: ReadonlyArray<string>) => {
    out.push(`### ${title} (${items.length})`, "", intro, "");
    out.push(...(items.length > 0 ? items : ["None."]), "");
  };
  const item = (entry: AddedLine) =>
    `- [ ] \`${entry.path}:${entry.line}\` ${clip(entry.text).replaceAll("`", "'")}`;

  out.push(`## Privacy review: ${base.slice(0, 12)} to the working tree`, "");

  // Hosts named in shipped source now that weren't at the base.
  const baseHosts = new Set<string>();
  let urlLines = "";
  try {
    urlLines = git([
      "grep",
      "--no-color",
      "-I",
      "-i",
      "-o",
      "-E",
      "(https?|wss?)://[a-z0-9.-]+|[\"'`(=]//[a-z0-9.-]+|[\"'`][a-z0-9.-]+\\.[a-z]+(:[0-9]+)?[\"'`/]|[\"'`][0-9]{1,3}(\\.[0-9]{1,3}){3}(:[0-9]+)?[\"'`/]",
      base,
      "--",
    ]);
  } catch (error) {
    // git grep exits 1 when nothing matches.
    if ((error as { status?: number }).status !== 1) throw error;
  }
  for (const line of urlLines.split("\n")) {
    const [, path, ...rest] = line.split(":");
    if (path !== undefined && isShippedSource(path))
      for (const host of hostsIn(rest.join(":"))) baseHosts.add(host);
  }
  const inventory = JSON.parse(tree.read(INVENTORY_PATH) ?? '{"hosts":{}}');
  const newHosts = [...hostUses(tree)]
    .filter(([host]) => !baseHosts.has(host) && !isReservedHost(host))
    .map(([host, uses]) => {
      const entry = inventory.hosts[host];
      const listed =
        entry === undefined
          ? "not listed yet"
          : "audit" in entry
            ? `listed: ${entry.audit.join(", ")}`
            : `listed: not contacted (${entry.notContacted})`;
      return `- [ ] **${host}** (${listed}): ${uses
        .slice(0, 3)
        .map((use) => `\`${use.path}:${use.line}\``)
        .join(", ")}${uses.length > 3 ? `, and ${uses.length - 3} more` : ""}`;
    });
  section(
    "New hosts",
    `Hosts shipped source names that it didn't before. For each: does the app connect to it, when, and with what? List it in \`${INVENTORY_PATH}\`, and add or extend the audit entry for a host it connects to.`,
    newHosts,
  );

  section(
    "New network calls",
    "Added lines in shipped source that open a connection. A host the code builds at run time doesn't show above; say where each goes.",
    shippedAdded.filter((entry) => NETWORK_CALL.test(entry.text)).map(item),
  );

  section(
    "Telemetry words",
    "Added lines that mention telemetry, analytics, metrics, crash reports, tracking or identifiers. Most are harmless; say which are.",
    shippedAdded.filter((entry) => TELEMETRY_WORD.test(entry.text)).map(item),
  );

  // A name on a removed line too was moved, not added.
  const seenEnv = new Set(
    Array.from(diff.matchAll(/^-.*$/gm), (line) => line[0]).flatMap(envNames),
  );
  const envItems: Array<string> = [];
  for (const entry of shippedAdded) {
    for (const name of envNames(entry.text)) {
      if (seenEnv.has(name)) continue;
      seenEnv.add(name);
      envItems.push(`- [ ] **${name}** \`${entry.path}:${entry.line}\``);
    }
  }
  section(
    "New environment variables read",
    "A new switch can turn a connection on, or name where it goes. Note what each does and its default.",
    envItems,
  );

  const lockBefore = lockfilePackages(readBase("pnpm-lock.yaml") ?? "");
  const lockAfter = lockfilePackages(tree.read("pnpm-lock.yaml") ?? "");
  const directBefore = directDependencies(readBase, basePaths);
  const directAfter = directDependencies(tree.read, tree.paths);
  const depItems: Array<string> = [];
  for (const [name, where] of directAfter) {
    if (!directBefore.has(name)) depItems.push(`- [ ] **${name}** added to ${where}`);
  }
  const transitive: Array<string> = [];
  for (const [name, versions] of lockAfter) {
    if (!lockBefore.has(name) && !directAfter.has(name))
      transitive.push(`${name}@${[...versions].join(", ")}`);
  }
  if (transitive.length > 0)
    depItems.push(`- [ ] New packages they bring in: ${transitive.join(", ")}`);
  const removed = [...lockBefore.keys()].filter((name) => !lockAfter.has(name));
  if (removed.length > 0) depItems.push(`- Removed packages: ${removed.join(", ")}`);
  const buildsBefore = allowedBuilds(readBase("pnpm-workspace.yaml") ?? "");
  for (const name of allowedBuilds(tree.read("pnpm-workspace.yaml") ?? "")) {
    if (!buildsBefore.has(name))
      depItems.push(`- [ ] **${name}** may now run its install script (\`allowBuilds\`)`);
  }
  // The native modules and crates declare their own dependencies, outside pnpm's lockfile.
  for (const entry of added) {
    if (
      NATIVE_MANIFEST.test(entry.path) &&
      entry.text.trim() !== "" &&
      !/^\s*(\/\/|#)/.test(entry.text)
    )
      depItems.push(item(entry));
  }
  section(
    "Dependencies",
    "What each new package is for, and whether it reports usage or errors, checks for updates or loads anything remote by itself.",
    depItems,
  );

  const checkFiles = new Set([
    INVENTORY_PATH,
    "docs/privacy/outbound-connections.md",
    "docs/operations/06_upstream-sync-privacy-review.md",
    "scripts/privacy-check.ts",
    "scripts/lib/privacy-check.ts",
    "scripts/lib/privacy-check.test.ts",
    "scripts/lib/privacy-report.ts",
    ".github/workflows/fork-ci.yml",
  ]);
  const checkItems = git(["diff", "--name-only", "--no-renames", base, "--"])
    .split("\n")
    .filter((path) => checkFiles.has(path))
    .map((path) => `- [ ] \`${path}\``);
  // The documented local command; root package.json changes for many other reasons.
  const command = (text: string | undefined) =>
    JSON.parse(text ?? "{}").scripts?.["privacy:check"] as string | undefined;
  const commandBefore = command(readBase("package.json"));
  const commandAfter = command(tree.read("package.json"));
  if (commandAfter !== commandBefore) {
    checkItems.push(
      `- [ ] \`package.json\` \`privacy:check\`: ${commandBefore === undefined ? "none" : `\`${commandBefore}\``} to ${commandAfter === undefined ? "none" : `\`${commandAfter}\``}`,
    );
  }
  section(
    "Checks changed",
    "The sync changed, or deleted, the checks, their lists or the CI that runs them. Say why for each.",
    checkItems,
  );
  return `${out.join("\n")}\n`;
}
