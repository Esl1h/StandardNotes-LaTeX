# StandardNotes LaTeX

[![CI](https://github.com/Esl1h/StandardNotes-LaTeX/actions/workflows/ci.yml/badge.svg)](https://github.com/Esl1h/StandardNotes-LaTeX/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Esl1h/StandardNotes-LaTeX)](https://github.com/Esl1h/StandardNotes-LaTeX/releases/latest)
[![License](https://img.shields.io/github/license/Esl1h/StandardNotes-LaTeX)](LICENSE)

<img src="public/logo512.png" alt="StandardNotes LaTeX logo" width="200" align="right">

A LaTeX editor for [Standard Notes](https://standardnotes.com), a free,
open-source, end-to-end encrypted notes app. The note stays plain LaTeX:
it remains readable, searchable, exportable and portable; the editor only
changes how you write it.

## Screenshots

The floating bar, the LaTeX source and the live preview (the note stays
plain LaTeX):

![The editor: source pane, floating bar and preview](.github/screenshots/latex.png)

The same note on a dark theme:

![The editor on a dark theme](.github/screenshots/latex-dark.png)

## What it has

1. A source pane with highlighting, autocomplete for commands and
   environments, folding, and LaTeX linting (unmatched environments,
   duplicate labels, references without a label)
2. A structured preview next to the source: math drawn by KaTeX, tables,
   lists, verbatim blocks; commands with no renderer keep their argument
   text, and the note keeps the LaTeX source as written. Long notes
   typeset only the blocks near the viewport, and a typing pause redraws
   only the edited block
3. Three modes, from the View menu: **Split**, **Source only** and
   **Preview only**, side by side or stacked, with a draggable divider
4. A floating bar, Milkdown-style: the menus and the insert tools in one
   centered pill that folds away from the button at its right end and
   comes back from a small pill in the corner
5. Insert tools for structure, text styles, math and blocks; inserting a
   command that needs a package adds the missing `\usepackage` to the
   preamble and says so
6. **Click a block in the preview** and the caret moves to it in the
   source
7. **Formula editing**: click a formula in the preview and edit it in a
   MathLive field; saving writes it back in its original shape
8. An outline panel of the document's headings, to jump around long
   documents
9. Find and replace in the source (`Ctrl/Cmd+F`)
10. **Edit > Format source**: the whole note formatted by prettier
    (unified-latex), applied through the editor so undo brings it back
11. File templates: article, Beamer presentation, exercise list
12. **Download source (.tex)**, named after the document's `\title`
13. Layout choices saved with the editor in your Standard Notes account;
    on phones the bars start collapsed
14. Opening a note never rewrites it: nothing is saved until you edit
15. Works with the Standard Notes web, desktop and mobile apps; follows
    the theme selected in the app
16. If the editor ever fails to render, the raw note text stays
    available and editable in a plain text area, and edits are still saved

## What it deliberately does not (yet)

- Compile to PDF: a WASM TeX engine needs tens of megabytes of runtime
  assets and a package service, which do not fit this project's privacy
  rules. Export the `.tex` and compile it where you prefer (Overleaf, a
  local TeX Live)
- Store anything outside the note, fetch anything at runtime, or add
  telemetry

## Note format

The note body is the LaTeX source itself. An empty note starts with a
template (`File > New document from template`) that shows the supported
structure. The preview is a reading aid: ambiguous or exotic commands show
their argument text instead of failing the note.

## Installation

Once version 0.1.0 is released:

1. In Standard Notes (web or desktop), open **Preferences**, then
   **Plugins**.
2. At the bottom, paste this URL into **Install Custom Plugin**:

   ```
   https://esli.cafe/StandardNotes-LaTeX/ext.json
   ```

3. Create a note, open the **Editor** menu and pick **LaTeX**.

While there is no release, you can run a dev build locally (below) and
install `http://localhost:3000/ext.dev.json` the same way.

## Privacy and network

Everything is stored inside your Standard Notes note, so it is encrypted
with the rest of your data. The editor has no telemetry and no network
access of its own, and the page's Content Security Policy allows scripts
and connections only from the plugin's own origin. An end to end test
fails when the editor loads any remote URL.

## Development and running locally

**Prerequisites:**

1. (Optional) Fork this repo on GitHub.
2. Clone it (or your fork) and run `npm install`.

### Testing inside your local Standard Notes app

```
npm run build
npm run server
```

Then install `http://localhost:3000/ext.dev.json` via **Preferences >
Plugins**. The dev extension uses a separate identifier (`LaTeX (Dev)`)
so it does not clash with the hosted one. When you're done, press
`Ctrl + C` to shut down the server.

### Checks

CI runs these on every push and pull request; run them before opening a
PR:

```
npm run typecheck       # TypeScript
npm run lint            # ESLint
npm run format:check    # Prettier
npm test                # unit and property tests (Vitest, fast-check)
npm run build           # production build
npm run check:build     # no unreferenced file in build/
npm run check:lockfile  # no git dependencies
npm run e2e             # end to end tests (Playwright)
```

Run `npx playwright install chromium` once before the first `npm run e2e`.
The e2e suite builds the plugin and drives it through a fake Standard
Notes host (`e2e/snHost.js`), including the opaque origin of the mobile
app.

## Releases

The extension is hosted on GitHub Pages from the `gh-pages` branch, at
`https://esli.cafe/StandardNotes-LaTeX/`. To cut a release:

1. On a branch, run `npm run version:bump X.Y.Z`, then
   `npm run changelog -- --tag vX.Y.Z`; commit both as
   `chore(release): vX.Y.Z` and merge the pull request.
2. On `main`, once its CI run is green, push the tag:

```
git tag -a vX.Y.Z -m vX.Y.Z && git push origin vX.Y.Z
```

The Release workflow fails unless the tag matches every version file. It
runs the checks, attaches `extension.zip` with `SHA256SUMS` and a build
provenance attestation to the GitHub release, and publishes the build to
Pages. Releases are immutable.

## Roadmap

- Keep up with Standard Notes and the dependencies: Dependabot updates
  reviewed weekly, a release when something users see changes
- Test on the real Standard Notes apps, including mobile and long notes
- A word count in the status line
- The community plugin repository (`standardnotes/plugins`) once it
  responds to the pending proposals there

What it will not do:

- Add a backend, accounts or telemetry
- Change the plain LaTeX note format, or store anything outside the note
- Compile anything on a remote service

## Project documents

- [SECURITY.md](SECURITY.md): security policy and supply chain practices
- [CONTRIBUTING.md](CONTRIBUTING.md): how to build, test and open PRs
- [CHANGELOG.md](CHANGELOG.md) and the decision records in
  [`docs/adr/`](docs/adr/)

## Trademark notice

LaTeX is a trademark of the LaTeX Project. This project is not affiliated
with or endorsed by the LaTeX Project.

## Credits and license

- Built on [Standard Notes](https://standardnotes.com),
  [CodeMirror](https://codemirror.net/),
  [unified-latex](https://github.com/siefkenj/unified-latex),
  [KaTeX](https://katex.org) and [DOMPurify](https://github.com/cure53/DOMPurify)
- Licensed under [AGPL-3.0](LICENSE) or later
