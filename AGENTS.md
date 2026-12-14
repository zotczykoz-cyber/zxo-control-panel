# Instructions for AI agents

This file is for AI coding assistants (Claude Code, Codex, Gemini CLI, Cursor and others) that install, read or change ZXO Control Panel. People can read it too. Two jobs come up; find yours.

## Job 1: set up a project so the app shows it

The person has added a project folder to the app (project switch → "Add a project") and asks you to fill it, or pasted the "Connect your project" prompt.

1. Work in the person's project folder, not in this repository.
2. The app reads `<project>/.zxo/data/*.json` and `<project>/.zxo/guides/*.md`. The complete format, with an example of every file and the rules, is in [`electron/data-format.md`](electron/data-format.md); a copy is written to `<project>/.zxo/README.md` when the project is added. Follow it exactly.
3. The most valuable file is `map.json`: areas the way the person thinks about the project, topics inside them, and the real files behind each topic. List a shared file under every topic that uses it, so the map can draw the connection.
4. Never write passwords, keys or tokens into these files, never change the project's own code, and do not guess addresses or deploy commands: ask.
5. A complete, made-up example of every file is in [`examples/demo-project/.zxo`](examples/demo-project/.zxo).
6. Older projects may have `.centrum/dane` and `.centrum/instrukcje` with Polish file names and keys (`serwery.json`, `nazwa`, `opis`). The app reads both formats. Keep the format a project already uses; new projects use `.zxo`.

## Job 2: change the app itself

Read [`README.md`](README.md) ("How it is built") first. Then:

- **Run and check:** `npm install`, `npm run dev`, `npm run typecheck` (must pass). `npm run app` builds the macOS app into `/Applications`.
- **Look before you claim.** Take a screenshot without clicking and look at it:
  `CENTRUM_HOME=/tmp/zxo-test CENTRUM_SHOT=/tmp/shot.png CENTRUM_TAB="Calendar" CENTRUM_WAIT=7000 npx electron .`
  `CENTRUM_HOME` must point to a test folder, never to the person's real data. `CENTRUM_TAB` is the English tab name. `CENTRUM_JS` runs a script in the window (click with a `setTimeout` of about 3 s; the data loads first). `CENTRUM_VIEW=tray` shows the menu bar panel. Check the light and the dark theme.
- **Texts.** English is the source language. Every visible text goes through `t("English sentence", { values })` in the window (`src/i18n.ts`) or `T("English sentence")` in the main process (`electron/i18n.cjs`). Add the translation of every new sentence to `src/i18n/{pl,es,fr}/<File>.json` or `electron/i18n/{pl,es,fr}.json`; the same English key must have the same translation in every file of a language. Plain words, full sentences, short button labels, no plural-dependent wording ("Files: {n}", not "{n} files").
- **Data files.** The internal shape uses the first (Polish) keys (`nazwa`, `opis`, `pliki`, …). `readJson` and `writeData` in `electron/main.cjs` translate between that shape and the English files on disk through `KEYS` and `FILE_NAMES`. A new English key that collides with one in `KEYS` (for example "note") gets renamed on read: pick another word. When you change a format, update `electron/data-format.md`, the demo project and the README together.
- **Safety rules (do not weaken):** commands come from the data files, never from text typed in the window; deploys, pushes, database actions, guide commands, starting Git and connecting a remote ask for confirmation; paths cannot leave the project folder (`inside()`); passwords and tokens are never read or stored; a deleted note goes to the Trash; nothing is sent over the network except checks of the sites the person listed and requests the person starts with a button (for example "Fetch from GitHub").
- **Look and motion.** Colours, glass, shadows and radii are tokens at the top of `src/styles.css`. Animate only `transform` and `opacity`. Icons only from `lucide-react`. On macOS two file names that differ only in letter case are the same file: never create such a pair.
- **Nothing personal in the repository.** No paths from your machine, no email addresses, no real project data, no screenshots of real projects (use `examples/demo-project`).

## Where things are

| Path | What |
|---|---|
| `electron/main.cjs` | Main process: projects, settings, data files, commands, site checks, Git, notes, AI tools, calendar, social accounts, map lines, menu bar panel. |
| `electron/data-format.md` | The project data format (also the text of the "Connect your project" prompt). |
| `src/App.tsx` | Shell, tabs, dashboard, servers, sites, project switch, settings. |
| `src/MapGraph.tsx`, `src/Extra.tsx` | Project map (map and list), guides, ⌘K search. |
| `src/Calendar.tsx` | Calendar with layers (events, plans, posts, logs, commits, AI sessions). |
| `src/Marketing.tsx` | Funnel, posts, logs, social accounts. |
| `src/Ai.tsx` | AI tools: usage, conversations, shortcuts; ChatGPT data export; links tab. |
| `src/Dev.tsx`, `src/Notebook.tsx`, `src/Connect.tsx`, `src/TrayPanel.tsx` | Checks, database, Git; notebook; connect card; menu bar panel. |
| `examples/demo-project` | A made-up project with every file filled in. |
