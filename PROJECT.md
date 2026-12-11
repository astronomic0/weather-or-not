# Project orientation

## Versions

Patch (1.0.1) for fixes, minor (1.1.0) for features, major (2.0.0) for a
redesign or a change that breaks saved settings. The roadmap is in `PLAN.md`.

## Releasing

1. Set `version` in `package.json` (`npm version x.y.z --no-git-tag-version`).
2. Add the entry to `CHANGELOG.md` and `DETAILED_CHANGELOG.md`.
3. Commit, then `git tag vx.y.z` and push the commit and tag.

The `release` workflow does the rest.
