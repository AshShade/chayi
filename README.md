# 差异 Chayi

> Multi-repo live diff viewer — group git repos into projects, see all changes at a glance.

Chayi watches your working trees and shows diffs in real-time through a browser UI. Built for developers juggling changes across multiple repositories simultaneously.

## Features

- **Multi-repo projects** — group related git repos, see all changes on one page
- **Side-by-side & unified** — toggle between split and inline diff views
- **Live updates** — file changes appear instantly via WebSocket (no refresh)
- **Branch + commit history** — see current branch and last 5 commits per repo
- **Context expansion** — 3-line context by default, expand to full file per diff
- **Collapse/expand** — click file headers to fold sections you're not interested in
- **Package aliases** — double-click a repo name to give it a short alias
- **Stable HEAD mode** — compare against the first non-WIP commit instead of HEAD
- **Configurable browse root** — set your workspace root for quick repo discovery
- **Dark theme** — GitHub-dark inspired, with word-level diff highlighting

## Quick Start

```bash
# Prerequisites: Bun (https://bun.sh)
bun install
bun run dev
# Open http://localhost:9527
```

## Usage

1. Create a project
2. Browse your filesystem to add git repos
3. Diffs appear automatically — edit files and watch them update live

## Architecture

```
client/          React + Vite + TypeScript + Tailwind v4
  └── @git-diff-view/react for diff rendering
server/          Hono on Bun + chokidar file watcher + WebSocket
  └── Config stored at ~/.config/chayi/config.json
```

Single-port dev setup: Vite proxies `/api` and `/ws` to the backend.

## Scripts

| Command | Description |
|---------|-------------|
| `bun run dev` | Start dev server (frontend + backend) |
| `bun run build` | Production build |
| `bun run start` | Production server |
| `bun run check` | Lint + unit tests |
| `bun run test:e2e` | Playwright E2E tests |

## Testing

- **53 unit tests** (server) — routes, git logic, config, watcher
- **18 unit tests** (client) — components, API layer
- **22 E2E tests** (Playwright) — full user flows, 1:1 with user stories

E2E tests run on isolated ports (9627/9628) with temp config — never touch your real settings.

## Configuration

Settings are accessible via the gear icon in the header:

| Setting | Description | Default |
|---------|-------------|---------|
| Compare base | `HEAD` or `Stable HEAD` (first non-wip commit) | HEAD |
| WIP prefix | Commit prefix to skip in stable-head mode | `wip:` |
| Browse root | Starting directory for file browser | `~` |

## Tech Stack

- [Bun](https://bun.sh) — runtime + package manager + test runner
- [Hono](https://hono.dev) — lightweight HTTP framework
- [React](https://react.dev) + [Vite](https://vite.dev) — frontend
- [Tailwind CSS v4](https://tailwindcss.com) — styling
- [@git-diff-view/react](https://github.com/MrWangJustToDo/git-diff-view) — diff rendering
- [shadcn/ui](https://ui.shadcn.com) — UI components (Radix primitives)
- [chokidar](https://github.com/paulmillr/chokidar) — file system watching
- [Playwright](https://playwright.dev) — E2E testing

## Development

```bash
# Run all checks before committing
bun run check

# Run E2E tests (separate from dev server)
bun run test:e2e

# Project structure
chayi/
├── server/src/       # API routes, git operations, file watcher
├── client/src/       # React components, styles
├── e2e/              # Playwright tests
├── USER_STORIES.md   # User story ↔ E2E test mapping
└── AGENTS.md         # AI development guidelines
```

## License

MIT
