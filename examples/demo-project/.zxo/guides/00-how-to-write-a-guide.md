---
title: How to write your own guide
group: ZXO Control Panel
description: Guides are plain text files in the project's guide folder. You can write them without programming.
---
## 1. Create a file

Copy any file from `.zxo/guides` and name it, for example, `50-my-guide.md`. The number at the start sets its place on the list.

## 2. Fill in the header

At the top of the file, between the `---` lines, write `title`, `group` (the heading it appears under) and `description` (one sentence).

## 3. Write the steps

Every step starts with a line beginning with `##`. A file path in backticks, such as `site/texts.mjs`, becomes a button that opens the file.

A command with a "Run" button is a block that starts with three backticks and the word `command`, with the folder after `cwd=`. The app always asks for confirmation.

## 4. Refresh

Press "Refresh" in the top right corner of the app. There is no need to rebuild it.
