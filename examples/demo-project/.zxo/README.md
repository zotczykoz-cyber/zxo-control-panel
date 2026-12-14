# ZXO Control Panel: project data format

This folder is read by ZXO Control Panel, a local macOS app that shows one project as tabs: servers, sites, a project map, guides, checks, database, links, AI shortcuts, marketing and a calendar. Everything the app shows comes from the files described here. People edit them by hand; AI assistants fill and update them.

Data folder: `.zxo/data/` (JSON files)
Guide folder: `.zxo/guides/` (Markdown files)
Every path inside the files is relative to the project root.

## Rules for whoever writes these files

1. Learn the project first: README, config files (package.json, pyproject.toml, docker-compose.yml and the like), the folder structure, scripts, documentation, deploy configuration.
2. Do not guess. If something cannot be found in the files (the live address of a site, a deploy command, an external dashboard, a social account), ask the person or leave the list empty.
3. Change only files in `.zxo/data/` and `.zxo/guides/`. Never touch the project's own code.
4. If a file already exists, extend it and keep what is there, including the `_about` field. Never remove an entry you did not add, unless the person asks.
5. Never write passwords, keys or tokens. You may only point to the file where accounts are kept (links.json, the "accounts" list).
6. Every path in "files", "file", "folder" and "cwd" must exist and be inside the project folder. Check before saving. Missing paths show up in red in the app.
7. Every command must work from a terminal in the given "cwd". checks.json holds read-only commands only (the app runs them without asking). In database.json mark a command that deletes or overwrites data with "dangerous": true. Deploys, database actions and guide commands always ask the person before they run.
8. Write "name", "title" and "description" texts in the language the project is run in, in plain full sentences, without jargon. A "name" is short; a "description" is one or two sentences. Keys and file names stay in English.
9. JSON: valid JSON, UTF-8, 2-space indent. An "id" is lowercase letters, digits and hyphens, unique within its file. Dates are YYYY-MM-DD, times HH:MM (24 h).
10. Every file is optional. Write only the ones that make sense for this project.

## Data files

### servers.json: what runs locally (site, panel, API, database, tools)

```json
{ "_about": "…", "servers": [ { "id": "site", "name": "Site", "brand": "site", "port": 3000, "cwd": "apps/site", "start": "npm run dev -- --port 3000", "url": "http://localhost:3000", "description": "What it is for and where its data comes from.", "files": ["apps/site/package.json"] } ] }
```

Optional fields: "stop" (a command that stops it, when ending the process is not enough), "previewOnly": true (the app only shows whether the port answers). "brand" is a short label for a part of the project; use the same labels in every file.

### sites.json: what runs in production, and external dashboards

```json
{ "_about": "…", "sites": [ { "id": "site", "name": "Site", "brand": "site", "url": "https://…", "cwd": "apps/site", "build": "npm run build", "deploy": "…", "note": "What to watch out for when deploying.", "files": ["apps/site/src"] } ], "links": [ { "name": "Hosting", "url": "https://…" } ] }
```

"build", "deploy" and "note" are optional. Write "deploy" only when you know the real deploy command.

### map.json: what is responsible for what

The most important file: it must let someone who does not know the code find the right file. The app draws it as a map. Areas are tiles; a solid line joins two things that list the same file, a dashed line joins two things where one file imports the other (the app reads import lines itself).

```json
{ "_about": "…", "areas": [ { "name": "Customer site", "brand": "site", "topics": [ { "name": "Texts on the site", "description": "What is here and when it changes.", "files": ["apps/site/src/texts.ts"] } ] } ] }
```

Split the project into areas the way its user thinks about it (features, screens, jobs), not the way folders lie. 3 to 10 areas, 1 to 8 topics per area, 1 to 6 files or folders per topic. Cover the whole project. List a file under every topic it really belongs to: shared files are how the map shows what is connected. Prefer files to folders: lines are drawn between files.

### checks.json: type checks, lint, tests, control scripts

```json
{ "_about": "…", "checks": [ { "id": "types", "name": "Site: types", "group": "Site", "cwd": "apps/site", "command": "npm run typecheck", "description": "What it checks." } ] }
```

If a check needs a running database or server, give it a group whose name starts with "Requires" ("Run all" skips those).

### database.json: only if the project has a database

```json
{ "_about": "…", "description": "Which database, where it runs, how it is changed.", "migrations": "db/migrations", "backups": "db/backups", "links": [ { "name": "Database dashboard", "url": "https://…" } ], "actions": [ { "id": "start", "group": "Local database", "name": "Start the local database", "description": "What it does.", "cwd": ".", "command": "…", "dangerous": false } ] }
```

### links.json: every place on the web that belongs to the project

```json
{ "_about": "…", "groups": [ { "name": "Hosting and domain", "links": [ { "name": "Hosting", "url": "https://…", "description": "What for." } ] } ], "accounts": [ { "name": "Test accounts", "file": "path/to/file", "description": "What is in it." } ] }
```

The app only shows whether an accounts file exists. It never reads it.

### shortcuts.json: ready prompts for AI assistants

```json
{ "_about": "…", "claude": [ { "id": "deploy", "name": "Deploy", "description": "One sentence.", "text": "The full prompt." } ], "codex": [], "gemini": [], "chatgpt": [] }
```

3 to 6 shortcuts that fit repeated jobs in this project. Any shortcut that sends or publishes something must end by asking to show the result before acting.

### marketing.json: sales logs, posts and social accounts

```json
{
  "_about": "…",
  "accounts": [ { "id": "instagram", "platform": "instagram", "handle": "name", "history": [ { "date": "2026-12-01", "followers": 120 } ] } ],
  "funnel": [ { "name": "Emails sent", "file": "docs/outreach.csv" }, { "name": "Replies", "file": "docs/outreach.csv", "column": "reply", "contains": ["yes"] } ],
  "calendar": [ { "name": "Posts", "folder": "docs/posts" } ],
  "logs": [ { "id": "outreach", "name": "Outreach", "file": "docs/outreach.csv", "description": "What it records.", "hide": ["address"] } ],
  "documents": [ { "name": "Plan", "file": "docs/plan.md" } ]
}
```

- "accounts": the project's own public profiles. "platform" is one of instagram, youtube, tiktok, linkedin, github, x. "handle" is the name without @, or a full profile address. "history" is optional: follower counts by date, added by the person in the app. Never store logins.
- A log is a CSV file with a YYYY-MM-DD date in the first column. List columns with personal data in "hide".
- A calendar entry is a folder whose subfolders start with a date (2026-12-16-christmas-post). These appear as posts in the Calendar tab.

### calendar.json: meetings, plans and deadlines

```json
{ "_about": "…", "events": [ { "id": "launch-call", "date": "2026-12-18", "time": "10:00", "title": "Call with the printer", "kind": "meeting", "details": "Bring the final file." } ] }
```

"kind" is one of meeting, plan, deadline, other. "time" and "details" are optional. Add only events the person confirmed or that are written in the project's documents. The Calendar tab also shows, without any file: posts from marketing.json, entries of the sales logs, Git commits and AI sessions of this project.

### search.json: documents whose text the search (⌘K) looks through

```json
{ "_about": "…", "files": ["README.md", "docs/glossary.md"] }
```

## Guides

One Markdown file per repeated job in this project (change a text, add a page, change the database, deploy, release), in `.zxo/guides/`. File name: a number, a hyphen, a short title, for example `10-change-a-text.md`. The number sets the order.

````markdown
---
title: Change a text on the site
group: Site
description: One sentence about what this guide does.
---
## 1. Open the file

Texts are in `apps/site/src/texts.ts`. A path in backticks becomes a button that opens the file.

## 2. Check

```command cwd=apps/site
npm run typecheck
```
````

A block that starts with the word "command" gets a "Run" button (the app always asks for confirmation). A block without it only gets a "Copy" button.

## When you are done

List the files you created or changed, and the questions you need the person to answer. Remind them to press "Refresh" in ZXO Control Panel.
