import { describe, expect, it, vi } from "vitest";
import { DefaultAudioEngine, createSimulatedVolumeSource } from "./index";

describe("audio engine lifecycle", () => {
  it("stops a source that is still starting", async () => {
    const source = createSimulatedVolumeSource();
    const engine = new DefaultAudioEngine(source);
    const startPromise = engine.start();
    engine.stop();
    await startPromise;
    expect(engine.status).toBe("stopped");
    expect(engine.getLevel()).toBeNull();
  });

  it("supports repeated start/stop cycles", async () => {
    const source = createSimulatedVolumeSource();
    const engine = new DefaultAudioEngine(source);
    await engine.start();
    expect(engine.status).toBe("running");
    engine.stop();
    expect(engine.status).toBe("stopped");
    await engine.start();
    expect(engine.status).toBe("running");
    engine.stop();
  });

  it("does not emit after stop", async () => {
    const source = createSimulatedVolumeSource();
    const engine = new DefaultAudioEngine(source);
    const spy = vi.fn();
    engine.subscribe(spy);
    await engine.start();
    await new Promise((r) => setTimeout(r, 150));
    engine.stop();
    const count = spy.mock.calls.length;
    await new Promise((r) => setTimeout(r, 150));
    expect(spy.mock.calls.length).toBe(count);
  });

  it("stale start on the same VolumeSource does not stop the newer start", async () => {
    const shared = createSimulatedVolumeSource();
    let releaseFirst!: () => void;
    const firstGate = new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });

    const originalStart = shared.start.bind(shared);
    let startCount = 0;
    shared.start = async () => {
      startCount += 1;
      const n = startCount;
      if (n === 1) {
        await firstGate;
      }
      await originalStart();
    };

    const engine = new DefaultAudioEngine(shared);
    const first = engine.start();
    // Second start on the SAME source — bumps generation and restarts shared.
    const second = engine.start();
    releaseFirst();
    await Promise.all([first, second]);

    expect(engine.status).toBe("running");
    await new Promise((r) => setTimeout(r, 150));
    // Newer start must still be producing samples after the stale first resolves.
    expect(engine.getLevel()).not.toBeNull();
    engine.stop();
  });
});
