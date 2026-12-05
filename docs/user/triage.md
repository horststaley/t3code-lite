# Triage an issue

Let your own coding agent investigate a V3 Studio problem—reading local logs/state, inspecting the source for your installed version (cloned from [horststaley/v3studio](https://github.com/horststaley/v3studio)), checking the known fixes in it, and writing a report. The agent follows the playbook bundled with your build, always asks before applying fixes, and never posts issues or comments: it gives you the full report to keep or share. Issues are turned off on this repository, so there is nowhere to file it.

## In the app

Open the command palette (`Cmd/Ctrl+K`) and run **Triage an issue**. A no-project thread opens on the active machine with the triage playbook attached—pick any provider, describe the problem, and send.

## In a terminal

If the app won't start or in-app triage fails, run:

```sh
v3studio triage
# Or choose a specific CLI agent and model:
v3studio triage --agent codex --model <model-id>
v3studio triage --agent antigravity
```

Supports Claude Code, Codex, and standalone Antigravity (`agy` on `PATH` with its own sign-in; V3 Studio's managed ACP runtime does not include the standalone terminal CLI).
