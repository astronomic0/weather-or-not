/** The place on Earth where the sun is directly overhead, to within about a degree. */
export function subsolarPoint(date: Date) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const n = (date.getTime() - start) / 86_400_000;
  const b = (2 * Math.PI * (n - 81)) / 365;
  const equationOfTime = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  const utc = date.getUTCHours() + date.getUTCMinutes() / 60;
  const lon = -15 * (utc - 12 + equationOfTime / 60);
  return { lat: -23.44 * Math.cos((2 * Math.PI * (n + 10)) / 365), lon: ((((lon + 180) % 360) + 360) % 360) - 180 };
}
