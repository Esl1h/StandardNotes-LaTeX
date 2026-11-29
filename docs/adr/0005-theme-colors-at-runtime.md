# 5. Read theme colors from the StyleKit variables at runtime

Date: 2026-11-29

## Status

Accepted

## Context

The host applies its theme by injecting a stylesheet with the
`--sn-stylekit-*` variables, at a moment the plugin does not control, and
the user can change it while the editor is open.

## Decision

Everything colors itself from the CSS variables, including the preview and
the KaTeX rules, and a `MutationObserver` on the head re-renders what
cannot follow a variable change. No theme of the app is hardcoded.

## Consequences

A theme the variables cannot express (no background or foreground set)
falls back to the light values hardcoded in the stylesheet as a last
resort.
