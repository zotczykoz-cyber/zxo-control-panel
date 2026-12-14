# Security policy

ZXO Control Panel runs commands in your project folders and reads files on your Mac, so security problems matter. Thank you for reporting them carefully.

## Supported versions

Only the latest release gets fixes.

## Reporting a problem

Please report privately through GitHub: **Security → Report a vulnerability** on this repository (a private security advisory). Do not open a public issue for a security problem.

Describe what an attacker could do, the steps to reproduce it, and the app version. You will get an answer within a week.

## What counts

Examples of what we want to hear about:

- A command running without the confirmation the app promises (deploy, push, database actions, guide commands).
- A path in a data file reaching outside the project folder.
- Text typed into the window, or content of a page or file, being run as a command.
- The app reading, storing or sending a password, key or token.
- Any network request the README does not describe.

The app is not signed or notarised yet; macOS warns about that on the first start. That is known and not a vulnerability.
