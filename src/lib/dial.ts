/** Wraps an index into 0..count-1, including negative values. */
export const wrap = (index: number, count: number) => ((index % count) + count) % count;

/** Shortest signed turn from one angle to another, in radians. */
export function angleDelta(from: number, to: number): number {
  const turn = Math.PI * 2;
  return ((((to - from + Math.PI) % turn) + turn) % turn) - Math.PI;
}

/** Turns a stream of small movements into whole steps, keeping the remainder. */
export function takeSteps(carried: number, size: number): [steps: number, remainder: number] {
  const steps = Math.trunc(carried / size);
  return [steps, carried - steps * size];
}
