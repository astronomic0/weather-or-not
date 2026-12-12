import { parseSettings, type Settings } from '../lib/settings';

/** The parts of the settings that make up how the app looks and sounds. */
export const LOOK_KEYS = ['theme', 'accent', 'pack', 'sound', 'tint', 'unit', 'hour12'] as const;
export type LookSettings = Pick<Settings, (typeof LOOK_KEYS)[number]>;

export interface Look {
  id: number;
  name: string;
  settings: LookSettings;
}

export const MAX_LOOKS = 12;

export const pickLook = (s: Settings): LookSettings => Object.fromEntries(LOOK_KEYS.map((k) => [k, s[k]])) as LookSettings;
export const nextId = (list: { id: number }[]) => Math.max(0, ...list.map((x) => x.id)) + 1;

export function parseLooks(raw: unknown): Look[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((l) => Number.isInteger(l?.id) && typeof l.name === 'string' && typeof l.settings === 'object' && l.settings !== null)
    .slice(0, MAX_LOOKS)
    .map((l) => ({ id: l.id as number, name: (l.name as string).slice(0, 24), settings: pickLook(parseSettings(JSON.stringify(l.settings))) }));
}
