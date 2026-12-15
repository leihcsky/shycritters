/**
 * Share-card module stub — Phase 5 implements Canvas export (1200×630 / 1080×1920).
 */

export interface ShareCardOptions {
  width: 1200 | 1080;
  height: 630 | 1920;
  includeClassName: false;
  demoWatermark: boolean;
}

export const DEFAULT_SHARE_CARD: ShareCardOptions = {
  width: 1200,
  height: 630,
  includeClassName: false,
  demoWatermark: false,
};

export function shareCardSupported(): boolean {
  return typeof document !== "undefined";
}
