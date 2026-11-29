# 2. No git dependencies

Date: 2026-11-29

## Status

Accepted

## Context

A dependency pinned to a git commit runs install scripts from code that no
registry has reviewed, and the lockfile alone cannot vouch for it.

## Decision

Every dependency comes from the npm registry. `scripts/check-lockfile.mjs`
fails the build before `npm ci` when the lockfile references a git URL.

## Consequences

An upstream fix lands only through a release; where a release lags behind
the fix, the dependency is vendored with its license and a comment, as
`src/vendor/` does for the component relay.
