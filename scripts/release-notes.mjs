// Prints one version's CHANGELOG entry, used as the GitHub release notes.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function notesFor(changelog, version) {
  const section = changelog
    .replace(/<!--[\s\S]*?-->/g, '')
    .split(/^## /m)
    .slice(1)
    .find((s) => s.startsWith(`${version} `));
  if (!section) throw new Error(`CHANGELOG.md has no entry for ${version}`);
  // GitHub shows single newlines as line breaks, so rejoin wrapped lines.
  return section.slice(section.indexOf('\n')).trim().replace(/\n[ \t]+(?![-*] )/g, ' ');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(notesFor(readFileSync('CHANGELOG.md', 'utf8'), process.argv[2]));
}
