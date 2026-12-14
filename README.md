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

- [Download](#download)
- [Install from source](#install-from-source)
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

## Download

Get the disk image for your Mac from the [latest release](https://github.com/zotczykoz-cyber/zxo-control-panel/releases/latest):

| Your Mac | File |
|---|---|
| Apple silicon (M1 and newer) | `ZXO-Control-Panel-<version>-arm64.dmg` |
| Intel | `ZXO-Control-Panel-<version>-x64.dmg` |

Open the disk image and drag **ZXO Control Panel** to Applications.

The app is not signed with an Apple Developer certificate yet, so macOS stops the first start with a warning that it cannot check the developer. Open it once like this: in Finder, right-click the app in Applications, choose **Open**, then **Open** again. On newer macOS versions, if there is no Open button: try to start it once, then go to **System Settings → Privacy & Security** and press **Open Anyway**. After that it starts normally.

On the first start the app opens a demo project, so every tab already shows something.

## Install from source

You need macOS and Node.js 20 or newer.

```bash
git clone https://github.com/zotczykoz-cyber/zxo-control-panel.git
cd zxo-control-panel
npm install
npm run dev
```

`npm run dev` builds the window and opens it in Electron. For a real app in the Dock and the menu bar:

```bash
npm run app
```

This builds `ZXO Control Panel.app` and copies it to `/Applications`. On the first start the app opens the demo project, so every tab already shows something.

<details>
<summary><b>Other commands</b></summary>

| Command | What it does |
|---|---|
| `npm run typecheck` | Checks the TypeScript code. |
| `npm test` | Runs the tests: data files, CSV, map lines, calendar, social accounts, ChatGPT export, guides, translations. |
| `npm run dist` | Builds a disk image to share, in `dist-app/` (add `-- --arch=x64` for Intel Macs). |
| `npm run build` | Builds the window into `dist/` without opening it. |
| `npm run icon` | Redraws the app icon (`icon-1024.png`). |
| `npm run brand` | Redraws the README wordmark and banner from the screenshots in `docs/screenshots`. |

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
