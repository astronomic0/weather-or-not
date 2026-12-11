# Architecture

| Path | Contents |
|---|---|
| `src/` | The interface, shared by Mac and web |
| `src/shared/` | Code used by both the interface and the Mac shell |
| `apps/desktop/` | Electron main process, preload and updater |
| `scripts/` | Build helpers |
| `tests/` | Unit tests |

The interface has no Node access. It reaches the Mac shell only through the
small bridge in `apps/desktop/preload.ts`.

## Updating

See `apps/desktop/updater.ts`. To test it without publishing, build with
`WN_UPDATE_FEED` pointing at a local server that mimics GitHub's
"latest release" response, and `WN_AUTO_INSTALL=1`. Both are fixed at build
time and are unset in release builds.
