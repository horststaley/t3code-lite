# Use V3 Studio as your default browser

On macOS, you can set the V3 Studio desktop app as your default web browser so links from other apps and local HTML files open directly in V3 Studio.

## Enable

Choose **V3 Studio** in **System Settings → Desktop & Dock → Default web browser** (switch back there anytime).

## How links open

- If the active thread has its browser panel open, the link opens as a new tab there; otherwise V3 Studio opens a new no-project thread with the browser panel maximized so you can ask an agent about the page right away.
- Pull request links for connected projects open in the PR view (when **Open pull requests in V3 Studio** is enabled).
- [Prompt links](./prompt-links.md) open as a draft when they point at a server you've added (or at upstream's hosted app, `app.t3.codes`).
