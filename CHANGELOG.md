# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and the project adheres to [Semantic Versioning](https://semver.org/).

## [0.4.3] - 2026-12-28

### Fixed

- Save an edited formula where it belongs
- Never format one note into another
- Keep a remote edit when a late echo arrives
- Add packages on a line of their own
- List headings with an escaped percent sign
- Move the divider the way the arrows point

## [0.4.2] - 2026-12-27

### Fixed

- Save an edit into the note on screen
- Do not resend a note after switching

## [0.4.1] - 2026-12-27

### Fixed

- The document wrapper lines never render as text

### Documentation

- The editor as it ships, with screenshots

## [0.4.0] - 2026-12-27

### Performance

- Only the blocks near the viewport are typeset

## [0.3.0] - 2026-12-27

### Performance

- The preview updates one block per pause

## [0.2.3] - 2026-12-27

### Added

- The bars as one floating Milkdown-style pill

### Fixed

- The preamble renders one statement per line
- Wait for the 200k first render past the CI runner's 5 s

## [0.2.2] - 2026-12-27

### Fixed

- The formula save works from preview-only mode
- The outline jump works from preview-only mode
- Pair each formula with its own source range
- Each save drops the payloads of the saves before it
- A commented-out verbatim no longer swallows the outline

### Documentation

- The source formatter in the feature list

## [0.2.1] - 2026-12-27

### Added

- Edit > Format source, with prettier in a lazy chunk

### Fixed

- Polyfill the Range measure jsdom lacks
- Type the Range polyfill as a DOMRectList
- Type the Range polyfill as a DOMRectList

## [0.2.0] - 2026-12-27

### Added

- Clicking the preview moves the caret in the source
- The formula editor opens from the preview
- The preamble assistant and the document templates

### Fixed

- Declare the notice setter before its first use

## [0.1.4] - 2026-11-29

### Added

- A zoom for the panes, and the preview at the app's editor size

## [0.1.3] - 2026-11-29

### Fixed

- A visible scrollbar in the preview, and bounded panes

## [0.1.2] - 2026-11-29

### Fixed

- The hidden bars come back as a visible pill

## [0.1.1] - 2026-11-29

### Fixed

- Strip labels from the preview's math

### Documentation

- A full-tour sample document

## [0.1.0] - 2026-11-29

### Added

- The LaTeX source pane and the KaTeX preview
- An outline panel of the document's headings

### Fixed

- Add the missing lint script

### Performance

- Render the preview from a chunk of its own

### Documentation

- Describe the project, its policy and its decisions
