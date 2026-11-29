# OVERVIEW.md — app-blocker

The **map**: what this project is and how it's planned. Rules for working in
the repo live in `CLAUDE.md`. Full screen-by-screen design lives in `DESIGN.md`.

---

## Goal

A Windows desktop app with two modes, picked from a home screen:

- **Study Block** (the original purpose): build groups of apps, give each group
  a study duration, press play. Until the time is up, every app in the group gets
  force-closed whenever it opens. Only one group can be active at a time.
- **Task Manager 2.0:** a live view of everything running, grouped by app, with
  CPU / memory / disk / network usage and right-click → kill.

Built solo and by hand as a learning project. Every line is typed by me; AI is
for questions, not code.

**v1 done (M7) =** someone else can install the `.exe` from a GitHub release and
block Discord for 25 minutes with Study Block. Then the repo goes public.
**Full done (M11) =** Task Manager 2.0 + settings + polish shipped on top of v1.

---

## How it works

Windows has no real "block" switch, so the app is really an app closer:

1. **List running processes:** PowerShell `Get-Process`, run from the Electron
   main process with `child_process.exec`.
2. **Apps, not processes:** one app (e.g. Discord) is a bundle of its main
   process plus its sub-processes, all shown under one name.
   - Study Block shows only the app name; sub-processes are hidden but blocked.
   - Task Manager shows the app name and can expand to show every sub-process.
   - How to detect which sub-processes belong to which app: decided in M2.
3. **Close an app:** `taskkill /F` on every process in the bundle.
4. **Enforcement loop:** `setInterval` every 1–2 s while a block is active.
   Catches apps I reopen and apps that restart themselves. Each kill shows a
   small notice ("Discord closed, you're locked in").
5. **Timer = stored end timestamp** (`Date.now() + duration`). Remaining time =
   end − now. No countdown variable: it drifts and resets on restart.
6. **Active block overlay:** covers the app's own window, can't be clicked
   away. The only way out early is the **End study session early** button.
7. **Session persistence:** groups + active block saved as JSON in
   `app.getPath('userData')`, loaded on launch, so closing the app doesn't end
   the block.
8. **Task Manager refresh:** every 0.5 s with all four stats. Known risk:
   spawning PowerShell that often may be slow, and per-process disk/network
   may not be available from `Get-Process`. Revisit in M9 if it doesn't hold up.

**Known limits (these go in the README):**

- Can't close apps running as admin unless the app also runs as admin.
- The user can always kill the app in Task Manager. Fine for a
  self-discipline tool.

**Safety:** test only on an empty Notepad. Hard-coded never-kill list:
`explorer.exe`, `svchost.exe`, `csrss.exe`, `winlogon.exe`, and the app itself.
Protected apps stay in the data, flagged, and look like normal rows. Task
Manager greys out **Kill** in their right-click menu; Study Block refuses to
add them to a group and plays a "can't block" shake. Kill code
re-checks the list itself right before killing. Every Task Manager kill asks
"Are you sure?" first.

---

## Decisions made (2026-11-28)

| Question                         | Decision                                                      |
| -------------------------------- | ------------------------------------------------------------- |
| Time on a group card             | The group's configured duration; countdown is in the overlay  |
| Multiple active groups           | No. One block at a time                                       |
| Overlay reach                    | Own window only; blocks clicks; exit only via "end early"     |
| Task Manager kill confirmation   | Always ask                                                    |
| Kill feedback during a block     | Small notice each time an app is closed                       |
| Task Manager refresh             | 0.5 s, CPU + mem + disk + net, risk accepted                  |
| Release plan                     | Ship Study Block alone as v1 (M7), then add Task Manager      |
| App vs. process                  | One app = main process + sub-processes, shown as one name     |
| Settings                         | Refresh rate, color theme, sound on/off (+ ideas below)       |
| Adding apps to a group           | Running apps first, then all installed apps A–Z, with icons   |
| Protected apps                   | Flagged, look normal; Kill greyed in right-click menu (TM); add refused + shake (SB) |

**Open: ask me before starting the milestone that needs it.**

| Question                                                              | Needed by |
| --------------------------------------------------------------------- | --------- |
| How to detect an app's sub-processes (name, parent process, folder)   | M2        |
| Are Study Block groups and Task Manager custom groups the same list?  | M3        |
| How to find installed apps and their icons on Windows                | M3        |
| Other settings: launch on startup, close-to-tray, edit "good job" names | M11     |

---

## Stack

| Layer         | Pick                                                     | Why                                                             |
| ------------- | -------------------------------------------------------- | --------------------------------------------------------------- |
| Runtime       | Electron                                                 | Web skills + Node access to Windows; reused in the next project |
| Language      | Plain JS through M7, TypeScript after                    | No build step before the first release                          |
| UI            | Plain HTML/CSS/JS                                        | A few screens; a bundler is overkill                            |
| Process ↔ UI  | `preload.js` + `contextBridge` + `ipcMain`/`ipcRenderer` | Electron's secure pattern; `nodeIntegration` stays off          |
| List apps     | PowerShell `Get-Process` via `child_process.exec`        | Built in, no packages, can output JSON                          |
| Close apps    | `taskkill /F`                                            | Built in                                                        |
| Block loop    | `setInterval` in main, 1–2 s                             | Simple; catches reopened apps                                   |
| Persistence   | JSON via `fs` in `userData`                              | Small objects; teaches file I/O                                 |
| Tray          | Electron `Tray` + `Menu`                                 | Built in                                                        |
| Context menu  | Electron `Menu` (right-click → kill)                     | Built in                                                        |
| Start on boot | `app.setLoginItemSettings` (optional)                    | Built in                                                        |
| Packaging     | electron-builder (NSIS)                                  | Same tool as the next project                                   |
| Testing       | Manual, Notepad as target                                | Safe and visible; revisit during the TS conversion              |

Tradeoff: Electron installers are big (~80MB+) and memory-heavy. Doesn't
matter for a learning project.

---

## Milestones

| #     | Milestone                                                                     | Learns                                                     |
| ----- | ----------------------------------------------------------------------------- | ---------------------------------------------------------- |
| M0 ✅ | Repo + empty Electron window                                                  | Setup, git/GitHub, Electron entry point                    |
| M1    | Show running apps in the UI (real names, protected ones marked)               | `child_process`, async output, IPC two-way                 |
| M2    | Process model: bundle sub-processes into apps, never-kill list, kill Notepad  | Data shaping, `taskkill`, safety rules                     |
| M3    | Groups: create, rename, add/remove apps, save to JSON                         | Data modelling, `fs`, `app.getPath`                        |
| M4    | Study Block grid of group cards + play → kill loop for that group             | Building DOM from data, IPC renderer → main, `setInterval` |
| M5    | Timer + "active" overlay + end early + kill notices                           | End-timestamp logic, modal UI, UI updates                  |
| M6    | "Finished" overlay + sound + random name; block survives restart; tray        | Audio, persistence on launch, `Tray`/`Menu`                |
| M7    | **v1 release:** Study Block only, `.exe`, README + screenshot, go public      | Packaging, release, docs                                   |
| M8    | Home screen with both modes + navigation                                      | Multiple screens, shared layout                            |
| M9    | Task Manager "All processes": live table, 0.5 s refresh, right-click kill     | Sampling CPU %, render performance, context menus          |
| M10   | Featured + custom grouping tabs, expandable sub-processes                     | Tree/collapsible UI, category mapping                      |
| M11   | Settings (refresh rate, theme, sound) + polish (edit jitter, search animation) | CSS variables, animations, saved preferences              |
| After | Convert to TypeScript                                                         | Types, refactoring                                         |

Rough estimate: ~12–16 work sessions to v1 (M7), ~25–35 to M11.

Out of scope until after M11 (parked in `IDEAS.md`): user accounts / sign-up,
usage tracking, suggested options, OS notifications, website blocking.

---

## Process (every milestone)

1. Check the "Open" decisions table; answer anything that milestone needs.
2. Read the docs first.
3. Try it alone for 20–30 min before asking.
4. Ask AI in teach mode: concepts, API names, hints, problem-only reviews.
5. Type every line. If I can't explain a line, it doesn't go in.
6. Break it on purpose: delete a line, see what fails.
7. Commit + push once the milestone works (`M2: kill loop works on notepad`).
8. A few lines in `Journal.md`: what broke, why, how I fixed it.

---

## Files

| File                    | Purpose                                                    |
| ----------------------- | ---------------------------------------------------------- |
| `CLAUDE.md`             | Rules for Claude Code in this repo                         |
| `OVERVIEW.md`           | This map                                                   |
| `DESIGN.md`             | Full UI/feature design, hand-off brief for other AI chats  |
| `Journal.md`            | Per-milestone notes, written by me                         |
| `IDEAS.md`              | Scope-creep parking lot, written by me                     |
| `.claude/settings.json` | Permission guardrails (blocks commits, pushes, `taskkill`) |

## Second laptop

`gh repo clone XxCaptainNinjaxX/app-blocker`, then `npm install`. Push from
one machine, pull on the other.
