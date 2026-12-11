import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { isNewer, readRelease } from '../src/shared/release';
import { notesFor } from '../scripts/release-notes.mjs';

describe('isNewer', () => {
  it('compares numerically, not as text', () => {
    expect(isNewer('1.10.0', '1.9.0')).toBe(true);
    expect(isNewer('v2.0.0', '1.9.9')).toBe(true);
    expect(isNewer('1.0.1', '1.0.0')).toBe(true);
  });
  it('rejects same, older and malformed versions', () => {
    expect(isNewer('1.0.0', '1.0.0')).toBe(false);
    expect(isNewer('1.0.0', '1.0.1')).toBe(false);
    expect(isNewer('latest', '1.0.0')).toBe(false);
  });
});

describe('readRelease', () => {
  const asset = {
    name: 'Right-on-Time-1.1.0-universal-mac.zip',
    browser_download_url: 'https://example.invalid/a.zip',
    digest: `sha256:${'a'.repeat(64)}`,
  };
  it('picks the Mac zip', () => {
    expect(readRelease({ tag_name: 'v1.1.0', assets: [asset] })?.version).toBe('1.1.0');
  });
  it('refuses a download with no checksum', () => {
    expect(readRelease({ tag_name: 'v1.1.0', assets: [{ ...asset, digest: null }] })).toBeNull();
  });
});

describe('notesFor', () => {
  const log = '# Changelog\n\n## 1.1.0 — 2027-01-01\n\n- new\n\n## 1.0.0 — 2026-12-10\n\n- first\n';
  it('returns only that version', () => {
    expect(notesFor(log, '1.1.0')).toBe('- new');
    expect(notesFor(log, '1.0.0')).toBe('- first');
  });
  it('fails when the entry is missing', () => {
    expect(() => notesFor(log, '9.9.9')).toThrow();
  });
});

describe('CHANGELOG.md', () => {
  it('has release notes for the current version', () => {
    const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
    expect(notesFor(readFileSync('CHANGELOG.md', 'utf8'), version)).not.toBe('');
  });
});
