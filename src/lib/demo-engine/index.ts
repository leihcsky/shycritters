/**
 * Demo engine stub — Phase 5 implements the ~15s accelerated walkthrough.
 * Phase 0B only reserves the module boundary and temporary-state contract.
 */

export interface DemoScriptStep {
  atMs: number;
  label: string;
  volumeRelative: number;
}

export interface DemoSessionConfig {
  /** Demo must never request the microphone */
  useMicrophone: false;
  /** Isolated temp state; must not mutate class progress */
  isolateProgress: true;
  durationMs: number;
  steps: DemoScriptStep[];
}

export const DEFAULT_DEMO_CONFIG: DemoSessionConfig = {
  useMicrophone: false,
  isolateProgress: true,
  durationMs: 15_000,
  steps: [
    { atMs: 0, label: "quiet", volumeRelative: 18 },
    { atMs: 3000, label: "discovery", volumeRelative: 22 },
    { atMs: 6000, label: "loud", volumeRelative: 80 },
    { atMs: 9000, label: "hide", volumeRelative: 75 },
    { atMs: 11000, label: "recover", volumeRelative: 25 },
    { atMs: 13000, label: "hatch-tease", volumeRelative: 20 },
  ],
};

export function isDemoIsolated(config: DemoSessionConfig): boolean {
  return config.isolateProgress && config.useMicrophone === false;
}
