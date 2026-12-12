export const FACES = ['Drift', 'Sky', 'Week'] as const;
export type Face = (typeof FACES)[number];
export const WAITS = [0, 2, 5, 10];

export interface SaverConfig {
  face: Face;
  /** Minutes without input on the Now screen before it starts; 0 means never. */
  after: number;
}

export const DEFAULT_SAVER: SaverConfig = { face: 'Sky', after: 0 };

export function parseSaver(raw: unknown): SaverConfig {
  const o = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  return { face: FACES.find((f) => f === o.face) ?? DEFAULT_SAVER.face, after: WAITS.find((w) => w === o.after) ?? DEFAULT_SAVER.after };
}

/** A repeatable number between 0 and 1 for the nth particle, so the weather scene looks the same each time. */
export const spread = (n: number, salt: number) => {
  const x = Math.sin(n * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
