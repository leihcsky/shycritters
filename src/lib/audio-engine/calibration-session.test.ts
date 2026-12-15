import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { CalibrationSession } from "./calibration-session";

describe("CalibrationSession", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("cancel() settles an in-flight run() Promise", async () => {
    const session = new CalibrationSession();

    // Force mic start to hang until cancelled via our mock path:
    // replace getUserMedia with a never-resolving promise.
    const getUserMedia = vi.fn(
      () =>
        new Promise<MediaStream>(() => {
          /* never resolves — cancelled via session.cancel() */
        }),
    );
    vi.stubGlobal("navigator", {
      mediaDevices: { getUserMedia },
    });
    vi.stubGlobal(
      "AudioContext",
      class {
        state = "running";
        createAnalyser() {
          return {
            fftSize: 2048,
            smoothingTimeConstant: 0,
            getFloatTimeDomainData: (buf: Float32Array) => buf.fill(0),
          };
        }
        createMediaStreamSource() {
          return { connect() {}, disconnect() {} };
        }
        resume() {
          return Promise.resolve();
        }
        close() {
          return Promise.resolve();
        }
      },
    );

    const runPromise = session.run({ timeoutMs: 60_000 });
    // Allow mic.start to begin
    await Promise.resolve();
    session.cancel();
    const result = await runPromise;
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).toBe("Calibration cancelled.");
    }

    vi.unstubAllGlobals();
  });

  it("timeout settles run during authorization wait", async () => {
    const session = new CalibrationSession();
    vi.stubGlobal("navigator", {
      mediaDevices: {
        getUserMedia: () => new Promise<MediaStream>(() => undefined),
      },
    });
    vi.stubGlobal(
      "AudioContext",
      class {
        state = "running";
        createAnalyser() {
          return { fftSize: 2048, smoothingTimeConstant: 0, getFloatTimeDomainData() {} };
        }
        createMediaStreamSource() {
          return { connect() {}, disconnect() {} };
        }
        resume() {
          return Promise.resolve();
        }
        close() {
          return Promise.resolve();
        }
      },
    );

    const runPromise = session.run({ timeoutMs: 1000, quietMs: 5000, talkMs: 5000 });
    await vi.advanceTimersByTimeAsync(1000);
    const result = await runPromise;
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).toMatch(/timed out/i);
    }

    vi.unstubAllGlobals();
  });
});
