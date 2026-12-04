import { tokenizeCliArgs } from "@t3tools/shared/cliArgs";
import { compareSemverVersions, parseSemver } from "@t3tools/shared/semver";

const T3CODE_CODEX_LAUNCH_ARGS_ENV = "T3CODE_CODEX_LAUNCH_ARGS";

export const resolveCodexLaunchArgs = (
  launchArgs?: string,
  environment: NodeJS.ProcessEnv = process.env,
) => {
  const override = environment[T3CODE_CODEX_LAUNCH_ARGS_ENV];
  return override?.trim() ? override : launchArgs?.trim() ? launchArgs : "";
};

const codexLaunchArgv = (launchArgs?: string): ReadonlyArray<string> => tokenizeCliArgs(launchArgs);

export const codexUsesStrictConfig = (launchArgs?: string) =>
  codexLaunchArgv(launchArgs).includes("--strict-config");

// Codex's own switch for the OpenAI analytics it sends by itself (Statsig metrics and events).
const CODEX_ANALYTICS_OFF = ["-c", "analytics.enabled=false"];

type MultilineQuote = '"""' | "'''";

/** What a TOML line leaves open: a multi-line string, and inline tables or arrays. */
interface TomlLineState {
  readonly quote: MultilineQuote | undefined;
  readonly depth: number;
}

const TOML_TOP_LEVEL: TomlLineState = { quote: undefined, depth: 0 };

// TOML 1.1, which Codex parses, lets inline tables span lines too.
const tomlStateAfter = (line: string, state: TomlLineState): TomlLineState => {
  let { quote, depth } = state;
  let index = 0;
  while (index < line.length) {
    const char = line[index];
    if (quote !== undefined) {
      if (quote === '"""' && char === "\\") {
        index += 2;
      } else if (char === quote[0]) {
        let run = 1;
        while (line[index + run] === char) run++;
        // A delimiter may follow up to two quotes that belong to the string.
        if (run >= 3) quote = undefined;
        index += Math.min(run, 5);
      } else {
        index++;
      }
    } else if (char === "#") {
      break;
    } else if (char === "{" || char === "[") {
      depth++;
      index++;
    } else if (char === "}" || char === "]") {
      depth = Math.max(0, depth - 1);
      index++;
    } else if (line.startsWith('"""', index) || line.startsWith("'''", index)) {
      quote = line.slice(index, index + 3) as MultilineQuote;
      index += 3;
    } else if (char === '"' || char === "'") {
      index++;
      while (index < line.length && line[index] !== char) {
        index += char === '"' && line[index] === "\\" ? 2 : 1;
      }
      index++;
    } else {
      index++;
    }
  }
  return { quote, depth };
};

/** Whether a Codex config.toml sets `analytics` at its top level, the only place Codex reads it. */
export const codexConfigSetsAnalytics = (configToml: string) => {
  let inTable = false;
  let state = TOML_TOP_LEVEL;
  for (const line of configToml.split("\n")) {
    if (state.quote === undefined && state.depth === 0) {
      const header = /^\s*\[\s*([^\]]*?)\s*\]/u.exec(line);
      if (header) {
        if (header[1] === "analytics") return true;
        inTable = true;
      } else if (!inTable && /^\s*analytics(?:\.enabled)?\s*=/u.test(line)) {
        return true;
      }
    }
    state = tomlStateAfter(line, state);
  }
  return false;
};

// A top-level key starts the -c value; anything later in it is nested in another key.
const ANALYTICS_OVERRIDE = /^(?:--config=|-c=)?analytics(?:\.enabled)?\s*=/u;

/** Turns Codex's analytics off unless the user set them, in config.toml or in launch args. */
export const codexAnalyticsOffArgs = (
  args: ReadonlyArray<string>,
  configSetsAnalytics: boolean,
): ReadonlyArray<string> =>
  configSetsAnalytics || args.some((arg) => ANALYTICS_OVERRIDE.test(arg))
    ? []
    : CODEX_ANALYTICS_OFF;

export const codexAppServerArgs = (
  launchArgs?: string,
  strictConfigVersion?: string | null,
  configSetsAnalytics = false,
) => {
  const args = codexLaunchArgv(launchArgs);
  // Strict config rejects this key before Codex 0.154. Leave unknown versions untouched.
  const setUnloadDelay =
    !args.includes("--strict-config") ||
    (strictConfigVersion != null &&
      parseSemver(strictConfigVersion) !== null &&
      compareSemverVersions(strictConfigVersion, "0.154.0") >= 0);
  return [
    "app-server",
    ...(setUnloadDelay ? ["-c", "thread_unload_delay_secs=0"] : []),
    ...codexAnalyticsOffArgs(args, configSetsAnalytics),
    ...args,
  ];
};

interface LaunchArgFilter {
  readonly switches: ReadonlySet<string>;
  readonly valueFlags: ReadonlySet<string>;
  readonly inlinePrefixes: ReadonlyArray<string>;
}

const SHARED_VALUE_FLAGS = ["--config", "-c", "--enable", "--disable"];
const SHARED_INLINE_PREFIXES = ["--config=", "-c=", "--enable=", "--disable="];

const MCP_LIST_FILTER: LaunchArgFilter = {
  switches: new Set(),
  valueFlags: new Set([...SHARED_VALUE_FLAGS, "--profile", "-p"]),
  inlinePrefixes: [...SHARED_INLINE_PREFIXES, "--profile=", "-p="],
};

const EXEC_FILTER: LaunchArgFilter = {
  switches: new Set(["--strict-config", "--oss"]),
  valueFlags: new Set([...SHARED_VALUE_FLAGS, "--local-provider", "--profile", "-p"]),
  inlinePrefixes: [...SHARED_INLINE_PREFIXES, "--local-provider=", "--profile=", "-p="],
};

const filterLaunchArgs = (launchArgs: string | undefined, allowed: LaunchArgFilter) => {
  const args = codexLaunchArgv(launchArgs);
  const kept: Array<string> = [];

  for (let index = 0; index < args.length; index++) {
    const rawArg = args[index];
    if (rawArg === undefined) continue;
    const arg = rawArg.replace(/^(-[cp])(?=[^=])/u, "$1=");

    if (allowed.switches.has(arg)) {
      kept.push(arg);
    } else if (allowed.valueFlags.has(arg)) {
      const value = args[index + 1];
      if (value !== undefined && !value.startsWith("-")) {
        kept.push(arg, value);
        index++;
      }
    } else if (allowed.inlinePrefixes.some((prefix) => arg.startsWith(prefix))) {
      kept.push(arg);
    }
  }

  return kept;
};

const MCP_LIST_DISABLED_FEATURES = new Set(["apps", "connectors", "plugins"]);
const EXEC_DISABLED_FEATURES = new Set([...MCP_LIST_DISABLED_FEATURES, "hooks", "codex_hooks"]);

// Codex can apply explicit --enable flags after trailing -c overrides.
const omitFeatureEnables = (args: ReadonlyArray<string>, features: ReadonlySet<string>) =>
  args.filter((arg, index) => {
    if (arg.startsWith("--enable=")) return !features.has(arg.slice("--enable=".length));
    if (arg === "--enable") return !features.has(args[index + 1] ?? "");
    return !(args[index - 1] === "--enable" && features.has(arg));
  });

export const codexExecLaunchArgs = (launchArgs?: string) =>
  omitFeatureEnables(filterLaunchArgs(launchArgs, EXEC_FILTER), EXEC_DISABLED_FEATURES);

export const codexMcpListLaunchArgs = (launchArgs?: string) =>
  omitFeatureEnables(filterLaunchArgs(launchArgs, MCP_LIST_FILTER), MCP_LIST_DISABLED_FEATURES);
