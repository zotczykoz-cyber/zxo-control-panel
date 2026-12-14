# Contributing

Thanks for looking. This is a small project with one maintainer, so short, focused changes are the easiest to review. If you work with an AI assistant, point it at [AGENTS.md](AGENTS.md).

## Getting started

```bash
npm install
npm run dev        # build the window and open it in Electron
npm run typecheck  # must pass before a pull request
npm test           # must pass too
```

Test on a separate data folder, not on your real notes:

```bash
CENTRUM_HOME=/tmp/zxo-test npm run dev
```

Then add `examples/demo-project` with the project switch.

## Ground rules

- **Nothing project-specific in the code.** What a project needs goes into its `.zxo` data files.
- **Keep the safety rules.** Commands are read from data files, never from the window. Deploy, push, database actions and guide commands ask for confirmation. Paths stay inside the project folder. Passwords are never read or shown. Nothing is sent out except checks of the listed sites.
- **Look before you claim.** For a visual change, attach a screenshot (see the `CENTRUM_SHOT` command in the README), in the light and the dark theme.
- **Style.** TypeScript and React function components, the existing class names in `src/styles.css`, colours only through the tokens at the top of that file, icons only from lucide, motion only with `transform` and `opacity`.
- **Text.** English is the source language: every visible text goes through `t("English sentence")` (window) or `T("English sentence")` (main process), with a translation added to each language file. Full sentences, plain words, short button labels.

## Good first contributions

- Another interface language (see "Languages" in the README).
- A graph view that also shows links between servers, sites and guides.
- Windows or Linux support for the parts that are macOS-only today (login shell, Trash, menu bar panel).
- Tests for the data file readers in `electron/main.cjs`.

## Reporting a problem

Open an issue with what you did, what you expected and what happened, plus the macOS and Node versions. Do not paste secrets or private project data into issues.

## Releases

The maintainer updates `CHANGELOG.md`, sets `version` in `package.json`, and pushes a tag such as `v0.4.0`. GitHub Actions then builds disk images for Apple silicon and Intel Macs and attaches them to the release.

By taking part you agree to the [code of conduct](CODE_OF_CONDUCT.md). Security problems: see [SECURITY.md](SECURITY.md).
