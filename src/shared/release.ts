export interface ReleaseInfo {
  version: string;
  zipUrl: string;
  sha256: string;
}

function parse(version: string): [number, number, number] | null {
  const m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(version);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

export function isNewer(candidate: string, current: string): boolean {
  const a = parse(candidate);
  const b = parse(current);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i]! > b[i]!;
  }
  return false;
}

/** Reads GitHub's "latest release" response. Returns null if it has no usable Mac download. */
export function readRelease(json: unknown): ReleaseInfo | null {
  const release = json as {
    tag_name?: unknown;
    assets?: { name?: unknown; browser_download_url?: unknown; digest?: unknown }[];
  };
  if (typeof release?.tag_name !== 'string' || !parse(release.tag_name)) return null;
  const version = release.tag_name.replace(/^v/, '');
  const zip = release.assets?.find((a) => String(a.name).endsWith(`-${version}-universal-mac.zip`));
  const digest = /^sha256:([0-9a-f]{64})$/.exec(String(zip?.digest));
  if (!zip || !digest || typeof zip.browser_download_url !== 'string') return null;
  return { version, zipUrl: zip.browser_download_url, sha256: digest[1]! };
}
