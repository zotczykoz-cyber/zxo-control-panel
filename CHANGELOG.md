# Changelog

All notable changes to ZXO Control Panel. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [semantic versioning](https://semver.org/).

## [Unreleased]

## [0.3.0] - 2026-12-14

First public release.

### Added
- Download: disk images for Apple silicon and Intel Macs, built by GitHub Actions for every version tag.
- Calendar tab with layers you switch on or off: meetings, plans and deadlines, posts, sales log entries, commits and AI sessions. Events are added and edited in the app (`calendar.json`).
- Social accounts in the Marketing tab: Instagram, YouTube, TikTok, LinkedIn, GitHub and X, with follower counts over time and public GitHub numbers on request.
- ChatGPT plan and usage from your own data export, read on your Mac.
- One description of the project data format (`electron/data-format.md`): the "Connect your project" prompt and the `.zxo/README.md` of every new project come from it.
- `AGENTS.md` with instructions for AI assistants that fill a project or change the app.
- The demo project opens on the first start; a downloaded app copies it to your folder.
- Tests (`npm test`) for data files, CSV, the map lines, the calendar, social accounts, the ChatGPT export, guides and translations.
- Continuous integration, issue and pull request templates, security policy, code of conduct.

## [0.2.0] - 2026-12-14

### Added
- New name, ZXO Control Panel, and a new icon.
- English as the source language, with Polish, Spanish and French in Settings.
- Project map drawn as a map: areas tied by shared files and by import lines; a view of each area.
- Git tab can start Git in a folder and connect a remote repository.
- AI tools tab for Claude Code, Codex, Gemini CLI and ChatGPT: usage, conversations of the project, ready prompts.
- Your own logo for each project.
- "Connect your project": a prompt that lets an AI assistant fill the project files.

### Changed
- Data files are written in English (`.zxo/data/servers.json`, `name`, `description`); the first format (`.centrum`) is still read.

## [0.1.0] - 2026-12-12

### Added
- First version: dashboard, servers, sites and deploys, project map, guides, ⌘K search, database, Git, checks, marketing, Claude and ChatGPT shortcuts with a usage meter, links, notebook and tasks, menu bar panel, site alerts.
- Glass look with a light and a dark theme.

[Unreleased]: https://github.com/zotczykoz-cyber/zxo-control-panel/compare/v0.3.0...HEAD
[0.3.0]: https://github.com/zotczykoz-cyber/zxo-control-panel/releases/tag/v0.3.0
