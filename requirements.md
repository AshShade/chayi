# Chayi (差异)

> Multi-repo live diff viewer. Group git repos into projects, watch for changes in real-time, view diffs in a web UI with syntax highlighting.

## Core Concepts

- **App**: The Chayi server. Runs on a host, serves web UI. Manages global settings.
- **Project**: A named collection of git repos. Created/managed in the web UI.
- **Package**: A git repo added to a project. Watched for changes in real-time.

## Tech Stack

- **Backend**: Bun (TypeScript)
- **Frontend**: React (TypeScript)
- **Real-time**: WebSocket (backend pushes file change events to frontend)
- **File watching**: chokidar or Bun's native fs.watch on package directories
- **Diff engine**: Backend runs `git diff` commands, sends unified diff to frontend
- **Syntax highlighting**: Frontend renders with diff2html or Monaco diff editor
- **Persistence**: JSON file on disk (projects, packages, settings)

## Features

### P0 — Core

1. **Project management**
   - Create/rename/delete projects in web UI
   - Each project has a name and a list of packages (git repos)

2. **Package management**
   - Browse host filesystem from web UI to add git repos to a project
   - Detect whether a directory is a git repo before allowing add
   - Remove packages from a project

3. **Live diff view**
   - Watch all packages in the active project for file changes
   - Show all non-gitignored changes (staged + unstaged + untracked)
   - No distinction between staged/unstaged — just "what's different from compare base"
   - Untracked files shown as fully-new (all green)
   - Update in real-time when files change on disk

4. **Diff display**
   - GitHub-style: single scrollable page with all file diffs rendered
   - Side-by-side layout by default, toggle to unified
   - 3 lines of context around each hunk
   - Per-file "expand to full" button (show entire file with changes highlighted)
   - Syntax highlighting

5. **File navigation**
   - Left sidebar: file list grouped by package
   - Click file → scroll to that file's diff section (anchor-based)
   - Show file count per package
   - Show change type indicator (M = modified, A = added, D = deleted)

6. **Compare base (app-level setting)**
   - Default: `HEAD` (latest commit on current branch)
   - Option: `Stable HEAD` — first ancestor commit whose message does NOT start with `wip:` (case-insensitive)
   - This is a global setting — when set, applies to ALL projects and ALL packages
   - The `wip:` prefix pattern should be configurable in settings

### P1 — Enhanced

7. **Commit comparison**
   - View commit log for a package
   - Select any two commits to compare (or compare a commit vs working tree)
   - Branch selector

8. **Search within diffs**
   - Ctrl+F to search across all rendered diffs

9. **Keyboard navigation**
   - `j`/`k` to jump between files
   - `[`/`]` to jump between hunks

## Non-Goals (explicitly out of scope)

- Remote repo support (GitHub/GitLab browsing) — local only
- Staging/committing from the UI
- Merge conflict resolution
- Code review / commenting features
- Multi-user / auth

## UI Layout

```
┌─────────────────────────────────────────────────────────────┐
│  [Project ▾]            Chayi              [⚙ Settings]     │
├───────────────┬─────────────────────────────────────────────┤
│               │                                             │
│  package-a/   │   ── package-a/src/main.ts ──────────────   │
│    ● main.ts  │   10  - const timeout = 5000;              │
│    ● utils.ts │   10  + const timeout = 10000;             │
│               │   11    const retries = 3;                  │
│  package-b/   │                                             │
│    + new.py   │   ── package-a/src/utils.ts ─────────────   │
│               │   ...                                       │
│               │                                             │
│               │   ── package-b/new.py ───────────────────   │
│               │   + (entire file content)                   │
│               │                                             │
└───────────────┴─────────────────────────────────────────────┘
```

## Data Model

```typescript
interface AppSettings {
  compareBase: 'HEAD' | 'stable-head';
  wipPrefix: string; // default: 'wip:'
  port: number;      // default: 9527
}

interface Project {
  id: string;
  name: string;
  packages: Package[];
}

interface Package {
  id: string;
  name: string; // display name (directory basename)
  path: string; // absolute path to git repo root
}

interface FileChange {
  packageId: string;
  filePath: string;       // relative to repo root
  changeType: 'M' | 'A' | 'D' | 'R'; // modified, added, deleted, renamed
  diff: string;           // unified diff content
}
```

## Architecture

```
┌─────────────┐       WebSocket        ┌──────────────┐
│   React UI  │ ◄────────────────────► │  Bun Server  │
│  (browser)  │       HTTP/REST         │              │
└─────────────┘                         │  - fs watch  │
                                        │  - git ops   │
                                        │  - config    │
                                        └──────────────┘
                                               │
                                        ┌──────┴───────┐
                                        │  filesystem  │
                                        │  (git repos) │
                                        └──────────────┘
```

**Backend responsibilities:**
- Serve React static build
- REST API: CRUD projects/packages, settings, filesystem browse
- WebSocket: push real-time file change events
- File watcher: watch all package directories, filter gitignored files
- Git operations: run `git diff`, `git status`, `git log` commands

**Frontend responsibilities:**
- Project/package management UI
- Diff rendering (side-by-side / unified)
- File navigation sidebar
- Settings panel
- WebSocket client for live updates

## Packaging & Distribution

- `npm install -g chayi` or `bunx chayi`
- Single command to start: `chayi` (opens browser at localhost:9527)
- Optional: `chayi --port 8080`
- Config stored at `~/.config/chayi/config.json`
- Open source on GitHub (MIT license)
