export interface NotesGroup {
  heading: string;
  items: { title: string; text: string }[];
}

/** One version's entry from CHANGELOG.md, ready to show in the app. */
export function notesFor(changelog: string, version: string): NotesGroup[] {
  const section = changelog
    .replace(/<!--[\s\S]*?-->/g, '')
    .split(/^## /m)
    .find((s) => s.startsWith(`${version} `));
  if (!section) return [];
  const groups: NotesGroup[] = [];
  for (const line of section.replace(/\n[ \t]+/g, ' ').split('\n')) {
    if (line.startsWith('### ')) groups.push({ heading: line.slice(4).trim(), items: [] });
    const item = /^- (?:\*\*(.+?)\*\*)?\s*(.*)$/.exec(line);
    if (item) groups.at(-1)?.items.push({ title: item[1] ?? '', text: item[2] ?? '' });
  }
  return groups;
}
