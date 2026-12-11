// Self-update for an app that is not signed with an Apple Developer ID.
// Apple's built-in updater requires that signature, so this downloads the
// release zip, checks it, and swaps the app bundle after quitting.
import { execFile, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { access, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { app, net, shell } from 'electron';
import { isNewer, readRelease, type ReleaseInfo } from '../../src/shared/release';
import type { UpdateState } from '../../src/shared/update';

declare const __UPDATE_FEED__: string;

const RELEASES_PAGE = 'https://github.com/astronomic0/weather-or-not/releases/latest';
const BUNDLE_ID = 'io.github.astronomic0.weatherornot';
const run = promisify(execFile);

const SWAP_SCRIPT = `
pid="$1"; new="$2"; target="$3"; backup="$target.previous"
while kill -0 "$pid" 2>/dev/null; do sleep 0.2; done
rm -rf "$backup"
mv "$target" "$backup" || { /usr/bin/open "$target"; exit 1; }
if /usr/bin/ditto "$new" "$target"; then
  rm -rf "$backup"
else
  rm -rf "$target"
  mv "$backup" "$target"
fi
/usr/bin/open "$target"
`;

let state: UpdateState = { status: 'idle' };
let stagedApp: string | null = null;
let busy = false;
const listeners = new Set<(s: UpdateState) => void>();

function set(next: UpdateState) {
  state = next;
  listeners.forEach((l) => l(next));
}

export const getState = () => state;
export const subscribe = (listener: (s: UpdateState) => void) => void listeners.add(listener);

/** .../Weather or Not.app/Contents/MacOS/Weather or Not -> .../Weather or Not.app */
const bundlePath = () => path.resolve(app.getPath('exe'), '../../..');

async function canSelfInstall(): Promise<boolean> {
  const bundle = bundlePath();
  if (!app.isPackaged || bundle.includes('/AppTranslocation/') || bundle.startsWith('/Volumes/')) {
    return false;
  }
  try {
    await access(path.dirname(bundle), constants.W_OK);
    await access(bundle, constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

async function download(release: ReleaseInfo): Promise<string> {
  const dir = path.join(app.getPath('userData'), 'updates');
  // Not fs.rm: Electron treats app.asar as a folder, so deleting an old download would fail.
  await run('/bin/rm', ['-rf', dir]);
  await mkdir(dir, { recursive: true });

  const response = await net.fetch(release.zipUrl);
  if (!response.ok) throw new Error(`Download failed (${response.status})`);
  const data = Buffer.from(await response.arrayBuffer());
  if (createHash('sha256').update(data).digest('hex') !== release.sha256) {
    throw new Error('The download did not match its checksum');
  }

  const zip = path.join(dir, 'update.zip');
  await writeFile(zip, data);
  await run('/usr/bin/ditto', ['-x', '-k', zip, dir]);
  const extracted = path.join(dir, 'Weather or Not.app');
  await run('/usr/bin/codesign', ['--verify', '--deep', '--strict', extracted]);
  const plist = await readFile(path.join(extracted, 'Contents/Info.plist'), 'utf8');
  const value = (key: string) => new RegExp(`<key>${key}</key>\\s*<string>([^<]*)</string>`).exec(plist)?.[1];
  if (value('CFBundleIdentifier') !== BUNDLE_ID || value('CFBundleShortVersionString') !== release.version) {
    throw new Error('The download is not the expected app');
  }
  await rm(zip);
  return extracted;
}

export async function check(): Promise<void> {
  if (busy || state.status === 'ready') return;
  busy = true;
  set({ status: 'checking' });
  try {
    const response = await net.fetch(__UPDATE_FEED__, {
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
    });
    // GitHub answers 404 when there is no release yet.
    if (response.status === 404) return set({ status: 'current' });
    if (!response.ok) throw new Error(`Could not reach GitHub (${response.status})`);
    const release = readRelease(await response.json());
    if (!release || !isNewer(release.version, app.getVersion())) return set({ status: 'current' });
    if (!(await canSelfInstall())) return set({ status: 'manual', version: release.version });
    set({ status: 'downloading', version: release.version });
    stagedApp = await download(release);
    set({ status: 'ready', version: release.version });
  } catch (error) {
    set({ status: 'error', message: error instanceof Error ? error.message : String(error) });
  } finally {
    busy = false;
  }
}

/** Runs only when the user clicks the update button. */
export async function apply(): Promise<void> {
  if (state.status === 'manual') return shell.openExternal(RELEASES_PAGE);
  if (state.status !== 'ready' || !stagedApp) return;
  spawn('/bin/sh', ['-c', SWAP_SCRIPT, 'swap', String(process.pid), stagedApp, bundlePath()], {
    detached: true,
    stdio: 'ignore',
  }).unref();
  app.quit();
}
