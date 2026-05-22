# AGENTS.md — Development Process

## Mandatory Checklist for Every Feature/Fix

When implementing any change, the following MUST be updated in the SAME commit:

### 1. User Story (USER_STORIES.md)
- Add/update the user story BEFORE writing code
- Stories describe user intent: "User does X → sees Y"
- Never write feature checkboxes ("X is configurable") — write outcomes ("User configures X → uses it and it works")

### 2. E2E Test (e2e/app.spec.ts)
- Every user story maps to at least one E2E test
- Test the full user flow (action → outcome), not just UI visibility
- Reset state in `beforeEach` (delete projects + reset settings)
- Use isolated ports (9627/9628) — never touch dev server

### 3. Unit Test
- Logic changes require unit tests (server: bun:test, client: bun:test + happy-dom)
- Use DI mocks (MemoryStore, mock GitClient) — never touch real filesystem
- Run `bun run check` (lint + all tests) before committing

### 4. Lint
- `bun run lint` must pass — no empty catches, no unused vars
- ESLint with no-empty rule enforced

## Order of Operations

```
1. Write/update USER_STORIES.md (what the user wants)
2. Write E2E test that would verify the story (RED — fails)
3. Implement the feature/fix
4. Verify E2E passes (GREEN)
5. Add unit tests for new logic
6. Run `bun run check` (lint + tests)
7. Commit everything together
```

## Running Tests

```bash
bun run check          # lint + server tests + client tests
bunx playwright test   # E2E (uses ports 9627/9628, safe alongside dev)
```

## Dev Server

```bash
# tmux session 'chayi', split panes
# Pane 0: cd server && bun --watch src/index.ts  (port 9528)
# Pane 1: cd client && bunx vite                 (port 9527)
```

## Architecture Rules

- config.ts = pure types only
- store.ts = ConfigStore interface
- file-store.ts = production (FileStore)
- memory-store.ts = tests (MemoryStore)
- git-client.ts = thin shell wrapper (excluded from coverage)
- git.ts = pure logic, injectable GitClient
- routes.ts = createApi(store) factory
- watcher.ts = injectable getChanges
