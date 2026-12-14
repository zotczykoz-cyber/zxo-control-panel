<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/wordmark-dark.png" />
    <img src="docs/assets/wordmark.png" alt="ZXO Control Panel" width="420" />
  </picture>
</p>

<p align="center">
  <a href="https://github.com/zotczykoz-cyber/zxo-control-panel/releases/latest"><img src="https://img.shields.io/github/v/release/zotczykoz-cyber/zxo-control-panel?style=flat&amp;color=2563eb&amp;label=download" alt="Latest release" /></a>
  &nbsp;
  <a href="https://github.com/zotczykoz-cyber/zxo-control-panel/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/zotczykoz-cyber/zxo-control-panel/ci.yml?branch=main&amp;style=flat&amp;label=CI" alt="CI" /></a>
  &nbsp;
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-24292f?style=flat&amp;logo=github&amp;logoColor=white" alt="MIT License" /></a>
  &nbsp;
  <img src="https://img.shields.io/badge/macOS-only-24292f?style=flat&amp;logo=apple&amp;logoColor=white" alt="macOS" />
  &nbsp;
  <img src="https://img.shields.io/badge/Electron-React-24292f?style=flat&amp;logo=electron&amp;logoColor=white" alt="Electron and React" />
  &nbsp;
  <img src="https://img.shields.io/badge/languages-EN%20%C2%B7%20PL%20%C2%B7%20ES%20%C2%B7%20FR-24292f?style=flat" alt="English, Polish, Spanish, French" />
  &nbsp;
  <img src="https://img.shields.io/badge/data-local%20only-2563eb?style=flat" alt="Local only" />
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/promo-dark.png" />
    <img src="docs/assets/promo.png" alt="ZXO Control Panel: your whole project in one window" width="100%" />
  </picture>
</p>

**ZXO Control Panel** is a local control panel for your projects on macOS. One window, and a glass panel under the menu bar icon, for everything you otherwise keep in ten terminal tabs, three dashboards and a notes file: dev servers, live sites and deploys, a real map of which file does what, a calendar of everything that has a date, guides with runnable steps, Git, checks, your social accounts, and every AI tool you use with its conversations and usage.

You do not fill it in by hand. Add your project folder, give the ready prompt to Claude Code, Codex, Gemini or ChatGPT, and the assistant writes a few plain files that the app reads. From then on the whole project is in front of you, and anyone can change it without asking an AI where things are.

<p align="center">
  <img src="docs/assets/tour.gif" alt="A tour of every tab" width="100%" />
</p>

<p align="center"><sub>Every picture shows the made-up demo project in <a href="examples/demo-project"><code>examples/demo-project</code></a>. The app opens it on the first start.</sub></p>

## Contents

- [Getting started](#getting-started)
  - [Option A: download the app](#option-a-download-the-app)
  - [Option B: build it from source](#option-b-build-it-from-source)
  - [If something does not work](#if-something-does-not-work)
- [Connect your own project](#connect-your-own-project)
- [A tour of the app](#a-tour-of-the-app)
- [How it works](#how-it-works)
- [The `.zxo` folder](#the-zxo-folder)
- [AI tools](#ai-tools)
- [Calendar](#calendar)
- [Social accounts](#social-accounts)
- [Languages](#languages)
- [Privacy and safety](#privacy-and-safety)
- [For AI agents](#for-ai-agents)
- [Develop](#develop)
- [FAQ](#faq)
- [License](#license)

## Getting started

There are two ways to run the app. Pick one.

| | Download the app | Build it from source |
|---|---|---|
| For | Anyone who wants to use it | Developers who want to change it or run the newest code |
| You need | A Mac | A Mac, Git and Node.js 20 or newer |
| Time | About 2 minutes | About 5 minutes |

### Option A: download the app

**Step 1. Check which Mac you have.**
Click the Apple menu  → **About This Mac**. If the line "Chip" says **Apple M1, M2, M3** or newer, you have Apple silicon. If it says "Processor" with **Intel**, you have an Intel Mac.

**Step 2. Download the disk image.**
Open the [latest release](https://github.com/zotczykoz-cyber/zxo-control-panel/releases/latest) and, under **Assets**, download the file for your Mac:

| Your Mac | File |
|---|---|
| Apple silicon (M1 and newer) | `ZXO-Control-Panel-<version>-arm64.dmg` |
| Intel | `ZXO-Control-Panel-<version>-x64.dmg` |

**Step 3. Install it.**
Double-click the downloaded `.dmg` file. In the window that opens, drag **ZXO Control Panel** onto the **Applications** folder. Then eject the disk image (the ⏏ button next to it in Finder's sidebar).

**Step 4. Open it the first time.**
The app is not signed with an Apple Developer certificate yet, so macOS asks once before it opens it:

1. Open **Applications** in Finder.
2. Right-click (or Control-click) **ZXO Control Panel** and choose **Open**.
3. In the message that says macOS cannot check the developer, click **Open**.

If there is no **Open** button: close the message, open **System Settings → Privacy & Security**, scroll down to the line about ZXO Control Panel and click **Open Anyway**, then confirm. From then on the app starts normally, from the Dock, Launchpad or Spotlight.

**Step 5. Look around.**
The app opens a made-up demo project, a bakery, so every tab already shows something. An hourglass icon also appears in the menu bar at the top of the screen: click it to start and stop servers without opening the window. Then [connect your own project](#connect-your-own-project).

### Option B: build it from source

**Step 1. Install Git.**
Open **Terminal** (Applications → Utilities → Terminal) and run:

```bash
xcode-select --install
```

A window offers to install the Command Line Tools; click **Install**. If it says they are already installed, go on.

**Step 2. Install Node.js 20 or newer.**
Download the **LTS** installer from [nodejs.org](https://nodejs.org) and run it, or, if you use Homebrew, run `brew install node`. Then check the version in a new Terminal window:

```bash
node --version
```

It must print `v20` or higher.

**Step 3. Download the code.**

```bash
git clone https://github.com/zotczykoz-cyber/zxo-control-panel.git
cd zxo-control-panel
```

**Step 4. Install what the app needs.**

```bash
npm install
```

This downloads Electron and the other tools into the `node_modules` folder. It takes a minute or two the first time.

**Step 5. Start the app.**

```bash
npm run dev
```

The window opens with the demo project. To stop it, quit the app (⌘Q) or press Ctrl + C in Terminal.

**Step 6 (optional). Install it as a real app.**

```bash
npm run app
```

This builds **ZXO Control Panel.app** for your Mac and copies it to Applications, with its own icon in the Dock and in the menu bar. Quit the running app first if it is open. Because you built it yourself, macOS does not ask for confirmation.

**Updating later.** In the same folder:

```bash
git pull
npm install
npm run app
```

<details>
<summary><b>All commands</b></summary>

| Command | What it does |
|---|---|
| `npm run dev` | Builds the window and opens the app from the source folder. |
| `npm run app` | Builds `ZXO Control Panel.app` for this Mac and copies it to Applications. |
| `npm run typecheck` | Checks the TypeScript code. |
| `npm test` | Runs the tests: data files, CSV, map lines, calendar, social accounts, ChatGPT export, guides, translations. |
| `npm run dist` | Builds a disk image to share, in `dist-app/` (add `-- --arch=x64` for Intel Macs). |
| `npm run build` | Builds the window into `dist/` without opening it. |
| `npm run icon` | Redraws the app icon (`icon-1024.png`). |
| `npm run brand` | Redraws the README wordmark and banner from the screenshots in `docs/screenshots`. |

</details>

### Optional: the AI tools

The app works without any AI tool. To use the "Run" buttons and see usage and conversations, install the command-line tools you use (each needs its own account) and sign in once in Terminal:

| Tool | Install | Then run once |
|---|---|---|
| Claude Code | `npm install -g @anthropic-ai/claude-code` | `claude` |
| Codex | `npm install -g @openai/codex` | `codex` |
| Gemini CLI | `npm install -g @google/gemini-cli` | `gemini` |

In the **AI** tab a green dot next to a tool means the app found it. ChatGPT needs nothing installed; see [AI tools](#ai-tools) for its numbers.

### If something does not work

<details>
<summary><b>"ZXO Control Panel cannot be opened because the developer cannot be verified"</b></summary>

Open it with right-click → **Open**, or use **System Settings → Privacy & Security → Open Anyway**, as in step 4 of option A. macOS asks only once.

</details>

<details>
<summary><b>"ZXO Control Panel is damaged and can't be opened"</b></summary>

macOS sometimes says this about downloaded apps that are not signed. Move the app to Applications first, then run this in Terminal and open it again:

```bash
xattr -dr com.apple.quarantine "/Applications/ZXO Control Panel.app"
```

</details>

<details>
<summary><b><code>npm install</code> or <code>npm run dev</code> fails</b></summary>

- Check `node --version`: it must be 20 or newer. Install a newer version from [nodejs.org](https://nodejs.org).
- Delete the `node_modules` folder and run `npm install` again.
- Make sure you are inside the `zxo-control-panel` folder (`cd zxo-control-panel`).

</details>

<details>
<summary><b>A "Run" button opens Terminal, but it says "command not found"</b></summary>

The AI tool is not installed, or Terminal cannot find it. Install it as in [the AI tools](#optional-the-ai-tools), open a new Terminal window and try `claude`, `codex` or `gemini` there first.

</details>

<details>
<summary><b>A server does not start</b></summary>

Open the server's row in the **Servers** tab to read its log. Most often the port is taken by another program, or the project needs `npm install` in its own folder first. The command the app runs is shown in the row, so you can also try it in Terminal.

</details>

<details>
<summary><b>How do I quit or remove the app?</b></summary>

Quit with ⌘Q, or from the menu bar icon → **Quit**. Servers started from the app stop when it quits. To remove it, delete **ZXO Control Panel** from Applications and, if you want to remove your notes and settings too, the folder `~/Documents/ZXO Control Panel`. Your projects and their `.zxo` folders are not touched.

</details>

## Connect your own project

<p align="center"><img src="docs/screenshots/connect.png" alt="Connect your project" width="88%" /></p>

1. **Choose the folder.** Open the project switch in the top bar and choose "Add a project". The app creates a `.zxo` folder in your project, guesses your dev servers and checks from `package.json`, and writes the full format description to `.zxo/README.md`.
2. **Give the prompt to an assistant.** The dashboard shows "Connect your project". Copy the prompt and paste it into Claude Code, Codex, Gemini or ChatGPT opened in that folder, or press one of the buttons to start the tool in Terminal right there. The assistant reads your project and fills the files: servers, live sites, the project map, checks, database actions, links, shortcuts, marketing, calendar and step-by-step guides. It is told never to write passwords, never to change your code, and to ask instead of guessing.
3. **Refresh.** Press the refresh button in the top bar. Every tab now shows your project. Correct any file by hand whenever you like; press refresh again.

The same screen is always in the project menu: "Connect your project (prompt for AI)".

## A tour of the app

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/dashboard.png" alt="Dashboard" /></td>
    <td width="50%"><img src="docs/screenshots/calendar.png" alt="Calendar" /></td>
  </tr>
  <tr>
    <td><b>Dashboard.</b> How many live sites answer, as one big number. Response times on black tiles, servers running now, uncommitted changes, recent commits, disk space.</td>
    <td><b>Calendar.</b> One month of meetings and plans, posts, sales log entries, commits and AI sessions. Each source is a layer you switch on or off.</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/map.png" alt="Project map, all areas" /></td>
    <td><img src="docs/screenshots/map-area.png" alt="Project map, one area" /></td>
  </tr>
  <tr>
    <td><b>Project map.</b> The areas of the project as tiles. A solid line joins areas that share a file; a dashed line joins areas where one uses the other.</td>
    <td><b>Inside an area.</b> Topics, the files behind them and the other areas they touch. Hover to light up what is connected, click a file to open it.</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/servers.png" alt="Servers" /></td>
    <td><img src="docs/screenshots/sites.png" alt="Sites and domains" /></td>
  </tr>
  <tr>
    <td><b>Servers.</b> Start, stop and open your local dev servers and read their logs. Servers started here stop when you quit the app.</td>
    <td><b>Sites and domains.</b> Status code and response time of every live site, with build and deploy buttons. Deploy always asks first.</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/guides.png" alt="Guides" /></td>
    <td><img src="docs/screenshots/git.png" alt="Git" /></td>
  </tr>
  <tr>
    <td><b>Guides.</b> Step-by-step Markdown guides. A file path becomes a button; a command block gets a Run button that asks before it runs.</td>
    <td><b>Git.</b> Start Git in a folder, connect GitHub, GitLab or your own server, see changes and diffs, commit the files you tick, pull and push.</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/checks.png" alt="Checks" /></td>
    <td><img src="docs/screenshots/database.png" alt="Database" /></td>
  </tr>
  <tr>
    <td><b>Checks.</b> Type checks, lint, tests and your own scripts with one button each, or all at once. Green or red, with the log.</td>
    <td><b>Database.</b> Your own database commands, migrations and backups. Commands that change data are marked and always ask first.</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/marketing.png" alt="Marketing and sales" /></td>
    <td><img src="docs/screenshots/ai.png" alt="AI tools" /></td>
  </tr>
  <tr>
    <td><b>Marketing and sales.</b> Your Instagram, YouTube, TikTok, LinkedIn, GitHub and X accounts with follower growth, a funnel and posts read from your own logs.</td>
    <td><b>AI tools.</b> Claude Code, Codex, Gemini CLI and ChatGPT: usage per day, project and model, the conversations of this project, and ready prompts.</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/notebook.png" alt="Notebook and tasks" /></td>
    <td><img src="docs/screenshots/links.png" alt="Links and accounts" /></td>
  </tr>
  <tr>
    <td><b>Notebook and tasks.</b> Notes as plain <code>.md</code> files and a to-do list, for one project or for all of them. A deleted note goes to the Trash.</td>
    <td><b>Links and accounts.</b> Every dashboard in one place. Shows where account files are kept without ever opening them.</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/search.png" alt="Search" /></td>
    <td><img src="docs/screenshots/settings.png" alt="Settings" /></td>
  </tr>
  <tr>
    <td><b>Search (⌘K).</b> Tabs, servers, sites, map topics, guides, files, and the text of your glossaries and notes.</td>
    <td><b>Settings.</b> Language (English, Polish, Spanish, French), light or dark glass, and your own logo for each project.</td>
  </tr>
</table>

<table>
  <tr>
    <td width="34%" align="center"><img src="docs/screenshots/menu-bar.png" alt="Menu bar panel" width="88%" /></td>
    <td width="66%"><img src="docs/screenshots/dashboard-dark.png" alt="Dashboard in the dark theme" /></td>
  </tr>
  <tr>
    <td><b>Menu bar panel.</b> Native macOS glass under the menu bar icon: start, stop and open servers and switch projects without opening the window.</td>
    <td><b>Dark glass.</b> Every screen has a light and a dark version.</td>
  </tr>
</table>

## How it works

```mermaid
flowchart LR
  subgraph Project["Your project folder"]
    Z[".zxo/data/*.json<br/>.zxo/guides/*.md"]
    C["Code, package.json,<br/>Git history, logs"]
  end
  subgraph Mac["This Mac"]
    H["Documents/ZXO Control Panel<br/>projects, settings, notes"]
    A["Session files of<br/>Claude Code, Codex, Gemini"]
  end
  AI["Your AI assistant"] -- "reads the project,<br/>writes .zxo files" --> Z
  Z --> M["Main process<br/>electron/main.cjs"]
  C --> M
  H --> M
  A --> M
  M <--> W["Window and<br/>menu bar panel"]
  M -. "only checks of the sites you list<br/>and buttons you press" .-> N(("Internet"))
```

- Everything the app shows comes from files. Your project keeps its own description in `.zxo/`; your notes, settings and project list live in one folder in Documents.
- The app never runs a command typed into the window. Commands come only from the data files, and every command that changes something asks first.
- Nothing is uploaded. The app talks to the internet only to check the live sites you listed, and when you press a button that says so (opening a link, fetching public GitHub numbers).

## The `.zxo` folder

```
your-project/
  .zxo/
    README.md        the full format, for people and AI assistants
    data/
      servers.json    what runs locally: name, port, cwd, start command, url, files
      sites.json      what runs in production: url, build and deploy commands, dashboards
      map.json        areas > topics > description and files (drawn as the project map)
      calendar.json   meetings, plans and deadlines
      checks.json     read-only checks: type checks, lint, tests
      database.json   database description, migrations, backups, actions
      links.json      dashboards, and where account files are kept (never read)
      shortcuts.json  ready prompts for Claude Code, Codex, Gemini and ChatGPT
      marketing.json  social accounts, funnel, posts calendar, CSV logs, documents
      search.json     documents that ⌘K searches inside
    guides/
      10-change-a-text.md   one guide per repeated job
```

Every file is optional and has an `_about` field that describes it. All paths are relative to the project folder and may not leave it. The complete format, with an example of every file and the rules an assistant must follow, is in [`electron/data-format.md`](electron/data-format.md). A filled-in example of every file: [`examples/demo-project/.zxo`](examples/demo-project/.zxo).

<details>
<summary><b>A guide with a runnable step</b></summary>

````markdown
---
title: Change a text on the site
group: Site
description: The title, tagline and opening hours are in one file.
---
## 1. Open the file

Every text of the site is in `site/texts.mjs`.

## 2. Check

```command cwd=.
npm run check
```
````

A path in backticks becomes a button that opens the file. A block that starts with `command` gets a Run button, which always asks for confirmation. A block without it only gets a Copy button.

</details>

<details>
<summary><b>How the map finds its lines</b></summary>

Two topics that list the same file are joined by a solid line ("share a file"). The app also reads the `import`, `export … from`, `require()`, CSS `@import` and relative Python imports of the mapped files and joins what uses what with a dashed line. Only files that are on the map take part, so the picture stays readable. When an assistant fills `map.json`, it is asked to list a shared file under every topic that really uses it.

</details>

<details>
<summary><b>Projects made with the first version</b></summary>

The first version of the app used a `.centrum` folder with Polish file names and keys (`serwery.json`, `nazwa`, `opis`). Both formats are read, and a file is written back in the format it already has.

</details>

## AI tools

The app reads what the command-line tools already keep on your Mac and adds it up. It does not talk to any AI service itself.

| Tool | Conversations of the project | Usage | Run a prompt in the project | Continue a conversation |
|---|---|---|---|---|
| Claude Code | yes | tokens per day, project and model | yes | yes |
| Codex | yes | tokens per day, project and model | yes | yes |
| Gemini CLI | yes | tokens per day, project and model | yes | no |
| ChatGPT | from your data export | messages per day and model, from your data export | copies the prompt and opens the site | opens it on chatgpt.com |

- **Usage** is counted from local session files. It is an estimate of your own use, not the provider's limit counter; a button opens the official one where there is one. Add your prices per million tokens to `cennik.json` in the app's folder to see an estimated cost.
- **ChatGPT** keeps nothing on your Mac. On chatgpt.com choose Settings → Data controls → Export data, download the zip from the email, and press "Import the data export". The file is read on your Mac only. Your plan is chosen by hand, because ChatGPT does not tell other apps.
- **Shortcuts** are ready prompts per tool, for one project or for all of them. "Run" opens Terminal in the project folder and starts the tool with the prompt.

## Calendar

<p align="center"><img src="docs/screenshots/calendar-dark.png" alt="Calendar in the dark theme" width="88%" /></p>

The calendar gathers everything with a date and lets you choose what it shows. The choice is kept per project.

| Layer | Comes from |
|---|---|
| Meetings | `calendar.json`, added and edited in the app |
| Plans and deadlines | `calendar.json` (kinds: plan, deadline, other) |
| Posts | dated folders of the marketing calendar, for example `docs/posts/2026-12-16-gingerbread` |
| Sales log entries | rows of the CSV logs in `marketing.json`, counted per day |
| Commits | the Git history of the project |
| AI sessions | Claude Code, Codex and Gemini sessions in this folder; click one to continue it |

Click a day to see its items; double-click a day to add an event.

## Social accounts

The Marketing tab keeps the public profiles of the project: Instagram, YouTube, TikTok, LinkedIn, GitHub and X. For each one you get a button for the profile, a button for the platform's own statistics page, and the follower counts you write down, so growth shows over time. GitHub numbers (followers, public repositories, stars) are fetched from its public API when you press "Fetch".

The app never asks for a password or a token. Reading the platforms' private statistics would need a developer app registered with each of them; this project deliberately stays without accounts and keys.

## Languages

English is the source language of the app and of every file it writes. Polish, Spanish and French are one click away in Settings.

Window texts are in `src/i18n/<language>/*.json`, dialog texts in `electron/i18n/<language>.json`. A missing translation falls back to English. To add a language, copy the `pl` files, translate the values and add one line to `LANGUAGES` in `src/i18n.ts` and `electron/i18n.cjs`.

## Privacy and safety

- **Local.** No account, no server, no telemetry, no analytics.
- **No secrets.** The app never reads, stores or shows passwords, keys or tokens. The Links tab only points to where account files are kept.
- **Confirmation.** Deploys, pushes, database actions, guide commands, starting Git and connecting a remote always ask first.
- **Contained.** Paths in data files cannot leave the project folder. Commands come only from the data files.
- **Undo.** A deleted note goes to the macOS Trash. Removing a project from the list leaves its folder untouched.

## For AI agents

If you are an AI assistant, read [`AGENTS.md`](AGENTS.md). It covers both jobs: filling a project's `.zxo` folder so the app shows it, and changing the app itself (how to run it, take screenshots without clicking, add translations, and the safety rules). `CLAUDE.md` and `GEMINI.md` point there too.

## Develop

| Path | What |
|---|---|
| `electron/lib.cjs` | Logic without Electron (data keys, CSV, map lines, calendar events, social accounts, ChatGPT export, guides), tested in `test/`. |
| `electron/main.cjs` | Main process: projects, settings, data files, commands, site checks, Git, notes, AI tools, calendar, social accounts, map lines, menu bar panel. |
| `electron/preload.cjs` | The bridge the window uses, `window.centrum`. |
| `electron/data-format.md` | The project data format; also the body of the "Connect your project" prompt. |
| `src/App.tsx` | Shell, tabs, dashboard, servers, sites, project switch, settings. |
| `src/MapGraph.tsx`, `src/Extra.tsx` | Project map (map and list), guides, ⌘K search. |
| `src/Calendar.tsx` | Calendar and its layers. |
| `src/Marketing.tsx`, `src/Socials.tsx` | Funnel, posts, logs; social accounts. |
| `src/Ai.tsx` | AI tools, ChatGPT data export, links. |
| `src/Dev.tsx`, `src/Notebook.tsx`, `src/Connect.tsx`, `src/TrayPanel.tsx` | Checks, database, Git; notebook; connect card; menu bar panel. |
| `src/styles.css` | The whole look. Colours, glass, shadows and radii are tokens at the top. |
| `examples/demo-project` | The made-up bakery used for the first start and every picture. |

Take a screenshot without clicking, on a test data folder:

```bash
CENTRUM_HOME=/tmp/zxo-test CENTRUM_SHOT=/tmp/shot.png CENTRUM_TAB="Calendar" CENTRUM_WAIT=8000 npx electron .
```

Built with Electron, React, TypeScript, Vite and lucide icons. The logic that does not need Electron lives in `electron/lib.cjs` and is covered by `npm test`; every push runs the type check, the tests and a build on GitHub Actions, and every version tag publishes disk images. See [CONTRIBUTING.md](CONTRIBUTING.md), [CHANGELOG.md](CHANGELOG.md) and [SECURITY.md](SECURITY.md).

## FAQ

**Does it work on Windows or Linux?**
Not yet. The login shell, the Trash and the menu bar panel are macOS-specific. Contributions are welcome.

**Does it send my code or my conversations anywhere?**
No. Everything is read and kept on your Mac. The only network requests are checks of the sites you listed and the buttons you press.

**Do I need an AI assistant?**
No. Every file is plain JSON or Markdown with a description of its format, and the demo project shows a complete example. The assistant only saves you the typing.

**Why "ZXO"?**
It is the name of the studio the app was first built for. The app itself is general: nothing about a particular project is in the code.

## License

[MIT](LICENSE). The name "ZXO" and the hourglass mark are not covered by the licence; use your own name and icon for a fork you distribute.

<p align="center"><sub>Po polsku: <a href="README.pl.md">README.pl.md</a></sub></p>
