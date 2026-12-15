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

  it("cancelled start does not stop a newer replacement source", async () => {
    const slow = createSimulatedVolumeSource();
    const originalStart = slow.start.bind(slow);
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    slow.start = async () => {
      await gate;
      await originalStart();
    };

    const engine = new DefaultAudioEngine(slow);
    const first = engine.start();
    const replacement = createSimulatedVolumeSource();
    const stopSpy = vi.spyOn(replacement, "stop");
    engine.setSource(replacement);
    await engine.start();
    release();
    await first;
    // Replacement may be stopped by setSource→start cycle, but the cancelled
    // first start must call stop only on `slow`, not an extra kill after running.
    expect(engine.sourceKind).toBe("simulated");
    expect(engine.status).toBe("running");
    // After first start resumes cancelled, it should stop `slow` only.
    expect(slow.getLevel()).toBeNull();
    // New engine should still be producing levels
    await new Promise((r) => setTimeout(r, 150));
    expect(engine.getLevel()).not.toBeNull();
    stopSpy.mockRestore();
    engine.stop();
  });
});
