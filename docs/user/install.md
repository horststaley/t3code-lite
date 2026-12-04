# Install T3 Code

T3 Code runs coding agents on your computer (or server) and lets you control them from the desktop app, web app, or mobile app. Install T3 Code on the machine where your agents will run first.

## Requirements

You need at least one installed, authenticated coding agent (provider) before starting a thread. You can launch T3 Code first and set up providers from the [Welcome page](./welcome-page.md) or **Settings → Providers**.

## Command line

Install the `t3` command to `~/.local/bin`:

```bash
# macOS / Linux
curl -fsSL https://raw.githubusercontent.com/horststaley/t3code-lite/main/scripts/install.sh | sh
```

```powershell
# Windows (PowerShell)
irm https://raw.githubusercontent.com/horststaley/t3code-lite/main/scripts/install.ps1 | iex
```

The scripts download `t3` from [this repository's releases](https://github.com/horststaley/t3code-lite/releases). This fork hasn't published any releases yet, so until it does, build from source with the [development runbook](../operations/00_development.md#first-checkout). Set `T3CODE_CHANNEL=nightly` for nightly builds or `T3CODE_VERSION=<ver>` to pin a version. (`npx t3` runs upstream T3 Code's npm package, not this fork.)

| Task                          | Command                                                                 |
| ----------------------------- | ----------------------------------------------------------------------- |
| Start server and open web app | `t3` (or `t3 ./my-project`)                                             |
| Start server without browser  | `t3 serve`                                                              |
| Set up remote access          | `t3 up` ([Remote access](./remote-access.md))                           |
| Run in the background         | `t3 service install` ([Background service](./background-service.md))    |
| Update                        | `t3 update`                                                             |
| Reclaim database space        | `t3 doctor` ([Details](./background-service.md#reclaim-database-space)) |
| Uninstall                     | `t3 uninstall`                                                          |

If `t3` reports a server is already running, connect with `t3 pair` or pass a separate `--base-dir`. Run `t3 --help` for all commands.

### Intel Macs

There is no standalone `t3` binary for Intel Macs. Build a server from source with `vp` ([development runbook](../operations/00_development.md#first-checkout)):

```bash
git clone https://github.com/horststaley/t3code-lite
cd t3code-lite && vp i && vp run build:desktop
node apps/server/dist/bin.mjs
```

## Desktop app

This fork has no desktop app builds yet. Run the desktop app from a source checkout with `vp run dev:desktop` ([development runbook](../operations/00_development.md#first-checkout)), or package an installable build yourself ([Desktop artifacts](../operations/00_development.md#desktop-artifacts)).

The T3 Code desktop apps on upstream's releases page and in package managers (Homebrew, winget, Scoop, the AUR, Nix) are upstream T3 Code's builds, not this fork's.

### The `t3` command

An installed (packaged) desktop app bundles `t3` and sets it up on first launch (manage anytime under **Settings → About → t3 command**); a desktop app run with `vp run dev:desktop` doesn't. Use **Add to PATH** if needed, then open a new terminal.

- **Open a folder in the running desktop app**: Run `t3 app` (or `t3 app ../my-project`) from a terminal, or drag folders from your file manager onto the desktop sidebar.

### Windows Subsystem for Linux

Select a WSL distro in **Settings → Sharing & access** to run agents and projects inside WSL (install provider CLIs inside that distro). T3 Code manages its own server runtime inside WSL automatically.

## Running beside T3 Code

This fork installs beside T3 Code and keeps its own state: its data lives in `~/.v3studio` (T3 Code's is in `~/.t3`), its desktop app has its own profile, app id and `v3studio://` links, and its background service has its own name (`v3studio.service` on Linux, `io.github.horststaley.v3studio.service` on macOS, a `v3studio-…` scheduled task on Windows). The `t3` command keeps its name for now. The desktop app's launcher is `~/.v3studio/bin/t3`. The install scripts put `t3` in `~/.local/bin`, and stop rather than replace a `t3` that T3 Code installed there; to install beside it, set `T3CODE_INSTALL_BIN_DIR` to another folder on your `PATH`, ahead of T3 Code's. Until a later change renames the command, a few things are still shared with T3 Code: the `t3` name itself, the managed-policy locations, and the Linux screen-capture helpers. Because its app links are its own, this fork's desktop app can't sign in to T3 Connect through T3 Tools' Clerk instance (the one `.env.example` sets up); that needs a Clerk instance of your own ([T3 Connect setup](../operations/02_connect-setup.md)).

Nothing moves over by itself. To start with your T3 Code threads and settings, first pause your scheduled tasks in T3 Code ([Scheduled tasks](./project-settings.md#scheduled-tasks-and-webhooks)), so the copies arrive paused. Then quit both apps and stop T3 Code's background service if it runs one (`t3 service uninstall` from T3 Code; install it again afterwards if you still want it), so nothing writes to `~/.t3` while you copy. Then copy once:

- **Server data**: copy `~/.t3/userdata` to `~/.v3studio/userdata` (on Windows, `%USERPROFILE%\.t3\userdata` to `%USERPROFILE%\.v3studio\userdata`). Then, in the copy, delete `environment-id`, `secrets/server-signing-key.bin` and every `secrets/cloud-*.bin` file: without that, both servers share one environment id, one session signing key and one T3 Connect link and credential. V3 Studio makes new ones on its next start; pair your devices with it and sign in to T3 Connect again. Saved remote environments don't carry over either (they're encrypted with T3 Code's key); add them again.
- **Threads and scheduled tasks**: after the copy, both apps hold the same threads and scheduled tasks. Resume each scheduled task in only one app, or it runs twice. Treat the copied threads as moved: work on them in one app only, and don't delete a thread in one app while the other still uses it, because deleting it removes the Git checkpoints both copies' diffs and reverts rely on.
- **Desktop app**: window size and position, and app settings such as the sidebar layout, come over with `userdata`. What the desktop app keeps in its own browser storage, such as dismissed notices, doesn't carry over.
- **Background service**: run `t3 service install` from this fork. T3 Code's own service keeps running until you remove it from T3 Code.

## Mobile app

This fork has no mobile app builds yet, and **Settings → About → Mobile app** says so. The T3 Code apps in the App Store and Google Play are upstream T3 Code's, not this fork's. To build the mobile app from source, see the [mobile app's README](../../apps/mobile/README.md).

The mobile app connects to a server on another machine via [remote access](./remote-access.md).

## Providers

Open **Settings → Providers** (web or desktop), select the environment, and enable the providers you use. Installation and sign-in always happen on the **environment's machine**.

| Provider         | Install and authenticate                                                                                                 | Guide                                     |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------- |
| **Codex**        | Connect with ChatGPT in Settings, or install [Codex CLI](https://developers.openai.com/codex/cli) and run `codex login`. | [Codex](./providers-codex.md)             |
| **Claude**       | Install [Claude Code](https://claude.com/product/claude-code) and run `claude auth login`.                               | [Claude](./providers-claude.md)           |
| **Grok Build**   | Enable Grok Build and sign in in Settings, or set `CURSOR_API_KEY`.                                                      | [Grok Build](./providers-grok.md)         |
| **Antigravity**  | Install managed runtime and sign in with Google in Settings.                                                             | [Antigravity](./providers-antigravity.md) |
| **OpenCode**     | Install [OpenCode](https://opencode.ai) and run `opencode auth login`.                                                   | [OpenCode](./providers-opencode.md)       |
| **Kiro**         | Install [Kiro CLI](https://kiro.dev/docs/cli/) and run `kiro-cli login`.                                                 | [Kiro](./providers-kiro.md)               |
| **Pi**           | Install [Pi](./providers-pi.md) (Node.js 22.19+) and run `pi` → `/login`.                                                | [Pi](./providers-pi.md)                   |
| **Muse Code**    | Install [Muse Code](https://dev.meta.ai/docs/muse-code) and run `muse login`.                                            | [Muse Code](./providers-muse.md)          |
| **fx**           | Install [fx](https://fx.sh) and run `fx login`.                                                                          | [fx](./providers-fx.md)                   |
| **ACP Registry** | Add GitHub Copilot and other agents in **Settings → Providers → Add provider → Show more**.                              | [ACP](./providers-acp.md)                 |

- **Binary path**: If a CLI isn't on the server's `PATH` (common with version managers), set **Binary path** in the provider's settings.
- **Updates**: Click **Update now** on outdated provider cards (supports Homebrew, mise `latest`, npm/pnpm/Yarn/Bun/Volta/Vite+, or the CLI's own updater; update Nix, Chocolatey, or pinned mise installs manually).
- **Multiple instances**: Add extra provider instances for separate accounts, API keys, or custom endpoints (mark secret env vars as sensitive).

### Provider check timeouts

If a working CLI times out during T3 Code's readiness check, increase its probe deadline (in milliseconds) in the server's environment (or systemd override / `service.env`) and restart:

```bash
T3CODE_CODEX_PROBE_TIMEOUT_MS=60000 T3CODE_CLAUDE_PROBE_TIMEOUT_MS=60000 t3 serve
```

| Provider     | Environment variable                   |
| ------------ | -------------------------------------- |
| Codex        | `T3CODE_CODEX_PROBE_TIMEOUT_MS`        |
| Claude       | `T3CODE_CLAUDE_PROBE_TIMEOUT_MS`       |
| Grok Build   | `T3CODE_CURSOR_PROBE_TIMEOUT_MS`       |
| Antigravity  | `T3CODE_ANTIGRAVITY_PROBE_TIMEOUT_MS`  |
| Kiro         | `T3CODE_KIRO_PROBE_TIMEOUT_MS`         |
| fx           | `T3CODE_FX_PROBE_TIMEOUT_MS`           |
| Pi           | `T3CODE_PI_PROBE_TIMEOUT_MS`           |
| Muse Code    | `T3CODE_MUSE_PROBE_TIMEOUT_MS`         |
| OpenCode     | `T3CODE_OPENCODE_PROBE_TIMEOUT_MS`     |
| ACP Registry | `T3CODE_ACP_REGISTRY_PROBE_TIMEOUT_MS` |

## Next steps

- [User guide index](./README.md): overview of how T3 Code works.
- [Working with threads](./thread-sidebar.md): start tasks and organize parallel work.
- [Permission modes](./permission-modes.md): control when agents ask before acting.
- [Remote access](./remote-access.md): connect from another device.
- [Updating T3 Code](./updating.md): keep apps, servers, and providers up to date.
