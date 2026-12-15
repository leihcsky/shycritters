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
});
