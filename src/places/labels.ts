export interface Spot {
  x: number;
  y: number;
}

/** Moves labels down just enough that none of them cover each other. */
export function spread<T extends Spot>(spots: T[], width = 100, height = 22): T[] {
  const placed: T[] = [];
  for (const spot of [...spots].sort((a, b) => a.y - b.y)) {
    let y = spot.y;
    for (const other of placed) {
      if (Math.abs(other.x - spot.x) < width && y < other.y + height) y = other.y + height;
    }
    placed.push({ ...spot, y });
  }
  return placed;
}
