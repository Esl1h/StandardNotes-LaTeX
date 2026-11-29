# 4. Preferences live in the component data

Date: 2026-11-29

## Status

Accepted

## Context

Layout choices (view, orientation, bars) should survive across devices,
but the plugin iframe has an opaque origin in the mobile app, where
localStorage is blocked or forgets.

## Decision

Preferences go to the component data Standard Notes keeps on the editor's
component item (`getComponentDataValueForKey`), which syncs with the
account; localStorage is the fallback before registration. Unknown values
fall back to the defaults.

## Consequences

Nothing about the layout is stored in the note. A store that throws before
registration only means the preference stays for the session.
