/**
 * Soft on-screen actor cap from the *visible scene frame* size.
 * Does not change discovery counts, residents, or saved progress — only how
 * many meadow instances MeadowEngine draws at once (engine already truncates).
 */
export function meadowMaxVisibleForFrame(
  frameWidth: number,
  frameHeight: number,
  hardCap = 40,
): number {
  const w = Math.max(0, frameWidth);
  const h = Math.max(0, frameHeight);
  const short = Math.min(w, h);
  const area = w * h;

  if (short < 360 || area < 280_000) return Math.min(hardCap, 10);
  if (short < 500 || area < 500_000) return Math.min(hardCap, 14);
  if (short < 700 || area < 900_000) return Math.min(hardCap, 22);
  return hardCap;
}
