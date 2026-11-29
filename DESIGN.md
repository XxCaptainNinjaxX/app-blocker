# DESIGN.md: app-blocker (working name "Study Block" / "Task Manager 2.0")

Hand-off brief for another AI or reviewer. It describes the **planned UI and
features**, the current state, and the open questions. It does not contain code.
The source is hand-drawn wireframes from 2026-11-26.

---

## 1. Context

- **Who:** a solo beginner developer building this to learn. They write all the
  code themselves, and AI is used for explanations and reviews only. Feedback
  should be about design, not implementation code.
- **Platform:** a Windows-only desktop app.
- **Stack (fixed):** Electron, plain JavaScript (CommonJS), plain HTML and CSS.
  No framework, bundler or TypeScript until after the first release.
  - Renderer security: `nodeIntegration` off and `contextIsolation` on. The
    renderer talks to main only through `preload.js` and `contextBridge`.
- **How "blocking" works:** Windows has no real block switch. The app lists
  running processes with a PowerShell or `tasklist` command, and force-closes
  blocked ones with `taskkill /F` in a loop every 1–2 s while a session is
  active.
- **Safety rule:** there is a hard-coded never-kill list (`explorer.exe`,
  `svchost.exe`, `csrss.exe`, `winlogon.exe` and the app itself). The only test
  target is an empty Notepad.
- **Current state:** about 3 working sessions in. The Electron window works, and
  IPC renderer→main→renderer works. A button lists the top 10 processes by
  memory into a basic HTML table. Filtering out protected names is in progress.
- **Original scope:** pick apps, block them for X minutes, Cancel button,
  session survives restart, tray icon, `.exe` release.
- **New scope:** two modes, described below. It is roughly 3× the original.

---

## 2. App structure

```
Home ──┬── Study Block   (original purpose: block app groups for a set time)
       └── Task Manager 2.0  (live process viewer + grouping + kill)
```

Every main screen has a **home button** (top-left), a title, and the
minimize/maximize/close buttons. In the bottom-left corner of every screen there
is an **avatar + username + settings gear**, which opens the settings tab.

---

## 3. Screens

### 3.1 Home

- The greeting reads "Hi [user]", followed by "What would you like to do?"
- There are two large choice cards side by side, each with a title and a
  picture or illustration:
  - **Study Block**
  - **Task Manager 2.0**
- Later features, parked and not part of v1:
  - A user account and sign-up system.
  - Usage tracking: what time each mode was opened, and how many times each
    option was chosen (a counter).
  - Based on the day or week, the app highlights a suggested option.
  - OS notifications registered with Windows (details still to research).

### 3.2 Study Block: main grid

- The screen is a grid of **group cards**, 3 per row and scrollable. The last
  slot is a **"+" card** that creates a new group.
- Each group card shows:
  - A **duration or timer** at the top-left, in red, e.g. `3:00:01`.
  - A **green play button** at the top-right that starts the block.
  - The **list of apps** in the group, e.g. Steam, Witcher, "Risk of Ra…"
    (long names are cut off with an ellipsis).
  - The **group name** at the bottom-left, e.g. "group1".
  - An **edit ✎** button at the bottom-right.

### 3.3 Study Block: edit mode (opened from ✎)

- The card turns into an editable state:
  - The timer is greyed out and editable.
  - A **red trash icon** deletes the group.
  - Each app has a **red ✕** that removes it.
  - An **"add"** row adds apps.
  - A **"finished"** button saves.
- While editing, the card wiggles like the iOS home screen ("jitter effect").

### 3.4 Study Block: search / add apps

- A **"Search"** pill button expands, with an outline animation, into a panel.
  The panel holds a search field and a **checkbox list** of apps to add to the
  group.
- The list shows **apps, not processes**. Each row is one app under its
  friendly name; its sub-processes are bundled in and hidden.
- **Order:** apps running right now come first, then every installed app in
  alphabetical order.
- **Icons:** every app shows its real icon everywhere it appears: the search
  list, the group card and edit mode.
- **Protected apps** (e.g. File Explorer) look exactly like every other app,
  with no grey-out. Clicking to add one does **not** add it to the group, and
  triggers a rejection instead:
  - the row does a quick horizontal shake ("jitter");
  - its text turns red, then slowly fades back to normal;
  - a popup says "App unable to block, try a different one".

### 3.5 Overlay: block active

- The overlay is modal. The background is **blurred and can't be used**.
- It shows "group1 **active**", "time remaining: __", and a red **"End study
  session early"** button.

### 3.6 Overlay: session finished

This overlay appears when the timer hits zero or the end button is pressed.

- It shows a party-popper icon and the text "You locked in for **[time]**!
  Good job **[name]**".
- `[name]` is chosen at random from a list: "Einstein", "genius",
  "brainiac", and so on.
- A **celebration sound** plays, e.g. "yippee".

### 3.7 Task Manager 2.0

The screen has three tabs: **All processes | Featured grouping | ≡ Custom**.
Data refreshes about every **0.5 s**.

- **All processes:** a table with the columns name, CPU %, memory %, disk %,
  network %. Multiple instances of the same app are grouped into one row, so
  all Chrome processes show as one "Chrome" row.
- **Featured grouping:** collapsible preset categories, for example:
  - Gaming: Steam, Discord, Witcher
  - Windows: Defender, Intel
  - Further presets: Windows/Microsoft, Code (VS Code, node), AI (Claude,
    Copilot), and **Other**, which catches anything not listed.
- **Custom:** collapsible groups the user creates (group1, group2, …, Other).
  - The ≡ button opens a **"Custom grouping"** panel listing the groups, with
    "add group".
  - **"Other" is mandatory** and can't be deleted.
- **Protected processes** such as Windows Defender look like normal rows. When
  you right-click one, the **Kill** option in the menu is **greyed out** and
  can't be clicked.
- **Right-click** on a process or group opens a context menu with **Kill**.
- **Color themes** can be chosen in settings.

---

## 4. Main feature list

1. Kill a specific running process (Task Manager 2.0). The process list can be
   grouped and filtered. For protected processes, Kill is greyed out in the
   right-click menu.
2. Select specific apps and block them for X time (Study Block).
3. Color themes.
4. Later: accounts, usage tracking, suggestions, OS notifications.

---

## 5. Decisions

### Decided (2026-11-28)

| Question                       | Decision                                                                 |
| ------------------------------ | ------------------------------------------------------------------------ |
| Time on a group card           | The group's configured study duration. The live countdown is in the overlay |
| Multiple active groups         | No. One block at a time                                                  |
| Overlay reach                  | Covers the app's own window only and blocks clicks. Exit early only via "End study session early" |
| Task Manager kill confirmation | Always ask "Are you sure?"                                               |
| Kill feedback during a block   | Small notice each time a blocked app is closed                           |
| Task Manager refresh           | 0.5 s with CPU + memory + disk + network. Performance risk accepted; revisit at M9 |
| Release plan                   | Ship Study Block alone as v1 (M7), then add Task Manager                 |
| App vs. process                | One app = main process + all its sub-processes, under one friendly name. Study Block shows only the name (sub-processes hidden but blocked). Task Manager shows the name and can expand to list every sub-process |
| Settings                       | Refresh rate, color theme, sound on/off. Groups are edited on their cards, not in settings |
| Adding apps that aren't running | The add list shows running apps first, then all installed apps A–Z, each with its icon |
| Protected apps                 | Never removed from the data. Every app/process carries a "protected" flag set from the one protected list. Rows look normal in both modes. Task Manager: Kill is greyed out in the right-click menu. Study Block: clicking to add one doesn't add it and plays the rejection animation |

### Still open (asked at the start of the milestone that needs it)

| Question                                                                 | Needed by |
| ------------------------------------------------------------------------ | --------- |
| How to detect which sub-processes belong to an app (same name, parent process, install folder) | M2 |
| Are Study Block groups and Task Manager custom groups the same list?     | M3        |
| How to find installed apps and their icons on Windows                    | M3        |
| Empty, first-launch and error states (e.g. kill denied for an admin app), tray behaviour | M4–M6 |
| Extra settings: launch on startup, close to tray, edit the "good job" name list | M11 |

---

## 6. Milestones

The plan ships Study Block first, as the original goal, then adds Task Manager.
Estimates are in working sessions of about 4 h each.

| #   | Milestone                                                                          | Est. sessions |
| --- | ---------------------------------------------------------------------------------- | ------------- |
| M0  | Repo + empty Electron window (done)                                                | —             |
| M1  | Show running apps in the UI (in progress)                                          | 1             |
| M2  | Process model: bundle sub-processes into apps, never-kill list, kill Notepad | 2–3          |
| M3  | Groups: create, rename, add/remove apps, save to JSON                              | 3–4           |
| M4  | Study Block grid of group cards + play → kill loop for that group                  | 2–3           |
| M5  | Timer (end timestamp) + "active" overlay + end early + kill notices                | 2–3           |
| M6  | "Finished" overlay + sound + random name; block survives restart; tray             | 2–3           |
| M7  | **v1 release:** Study Block only, `.exe`, README, GitHub release, go public        | 2             |
| M8  | Home screen with both modes + navigation                                           | 1–2           |
| M9  | Task Manager "All processes": live table, 0.5 s refresh, right-click kill + confirm | 3–4          |
| M10 | Featured + custom grouping tabs, expandable sub-processes                          | 3–4           |
| M11 | Settings (refresh rate, theme, sound) + polish (edit jitter, search animation)     | 3–5           |
| —   | Later: TypeScript conversion, accounts, tracking, suggestions, notifications       | —             |

**Total:** about 25–35 sessions. About 12–16 of those come before the v1
release.
