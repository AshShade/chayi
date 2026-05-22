# User Stories

Each story maps to one or more E2E tests. `✅` = covered, `❌` = not yet.

## Project Management
- ✅ First-time user sees Welcome page and can create a project
- ✅ User can create a second project from the header dropdown
- ❌ User can rename a project (no UI yet)
- ✅ User can delete a project
- ✅ User can switch between projects via dropdown

## Package Management
- ✅ User can open file browser to add a git repo (sidebar "Add package" button or EmptyProject "Browse filesystem")
- ✅ Modal stays open after adding (add multiple without re-navigating)
- ✅ Non-git directory rejected (API returns 400)
- ✅ User hovers package → trash icon appears → clicks → confirms in dialog → package removed
- ✅ User changes browse root → opens file browser → it starts at the new root
- ✅ User adds a package → sees "added" label instead of "add" button (can't add twice)
- ✅ User double-clicks package name → types alias → it persists across refresh

## Diff View
- ✅ Empty state shows when no changes
- ✅ User clicks toggle → diffs switch between side-by-side and unified layout
- ✅ User clicks file header to collapse/expand diff (expanded by default, entire header clickable)
- ✅ User clicks "full file" → sees full context, clicks "3 lines" → back to default
- ✅ User adds a new untracked file → it appears in diff as added (green)
- ✅ User modifies a tracked file → diff shows the change with highlighted words

## File Navigation
- ✅ User clicks file name in sidebar → page scrolls to that file's diff

## Settings
- ✅ User opens settings and changes compare base → diffs use new base
- ✅ User changes browse root → file browser starts at that path
- ✅ Settings persist across page refresh

## Real-time Updates
- ✅ User modifies a file → diff updates without page refresh (WebSocket)
- ✅ User sees current branch + commit history per package, updates in real-time on file changes

## Data Persistence
- ✅ Project persists after page refresh

## Quality of Life
- ❌ PWA: app installable as chromeless window (manifest exists, not E2E testable)
