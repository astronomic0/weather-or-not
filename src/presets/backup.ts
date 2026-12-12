import { parseAlerts } from '../alerts/rules';
import { parseSettings } from '../lib/settings';
import { parseThemes } from '../theme/themes';
import { parsePlace, parsePlaceList } from '../weather/model';
import { parseSaver } from '../saver/model';
import { parseLooks } from './model';

const PREFIX = 'weather-or-not.';

/** What gets saved to a file. Forecasts, radar and sent-alert records are left out. */
const SECTIONS: Record<string, (raw: unknown) => unknown> = {
  settings: (raw) => parseSettings(JSON.stringify(raw)),
  themes: parseThemes,
  looks: parseLooks,
  alerts: parseAlerts,
  saver: parseSaver,
  places: parsePlaceList,
  place: parsePlace,
};

export function makeBackup(read: (key: string) => string | null): string {
  const data: Record<string, unknown> = {};
  for (const name of Object.keys(SECTIONS)) {
    const raw = read(PREFIX + name);
    if (raw === null) continue;
    try {
      data[name] = JSON.parse(raw);
    } catch {
      // A damaged entry is skipped rather than blocking the export.
    }
  }
  return JSON.stringify({ app: 'weather-or-not', format: 1, data }, null, 2);
}

/** Checks the whole file before returning anything to write. Throws a readable message. */
export function readBackup(text: string): [key: string, value: string][] {
  let file: { app?: unknown; format?: unknown; data?: Record<string, unknown> };
  try {
    file = JSON.parse(text);
  } catch {
    throw new Error('That file is not readable.');
  }
  if (file?.app !== 'weather-or-not' || file.format !== 1 || typeof file.data !== 'object' || !file.data) {
    throw new Error('That is not a Weather or Not backup.');
  }
  return Object.entries(SECTIONS)
    .filter(([name]) => name in file.data!)
    .map(([name, parse]) => [PREFIX + name, JSON.stringify(parse(file.data![name]))]);
}
