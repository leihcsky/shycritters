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

/**
 * Runtime draw-cap adjustment. Discovery totals are independent: a lower cap
 * only hides older meadow actors. Newest rewards stay on stage.
 */
export function nextAdaptiveDrawCap(input: {
  current: number;
  target: number;
  fps: number;
  minCap?: number;
}): number {
  const minCap = Math.max(1, input.minCap ?? 8);
  const target = Math.max(minCap, Math.floor(input.target));
  const current = Math.min(target, Math.max(minCap, Math.floor(input.current)));
  if (!Number.isFinite(input.fps) || input.fps <= 0) return current;
  if (input.fps < 24) return Math.max(minCap, current - 4);
  if (input.fps >= 48 && current < target) return Math.min(target, current + 2);
  return current;
}
