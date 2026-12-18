import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const METRICS_PATH = path.join("docs", "meadow-density-metrics.json");

const DENSITIES = [40, 50, 80, 100, 150] as const;

const PROFILES = [
  {
    name: "desktop-1920",
    width: 1920,
    height: 1080,
    cpuThrottle: 1,
  },
  {
    name: "laptop-1366",
    width: 1366,
    height: 768,
    cpuThrottle: 1,
  },
  {
    name: "low-end-throttled",
    width: 1366,
    height: 768,
    cpuThrottle: 4,
  },
  {
    name: "phone-390",
    width: 390,
    height: 844,
    cpuThrottle: 1,
  },
] as const;

async function measureFps(page: Page, ms = 3500): Promise<number> {
  return page.evaluate(async (duration) => {
    let frames = 0;
    const start = performance.now();
    await new Promise<void>((resolve) => {
      const tick = (now: number) => {
        frames += 1;
        if (now - start >= duration) resolve();
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    const elapsed = performance.now() - start;
    return (frames * 1000) / elapsed;
  }, ms);
}

test.describe("meadow density stress", () => {
  test.describe.configure({ timeout: 90_000 });

  for (const profile of PROFILES) {
    for (const density of DENSITIES) {
      test(`${profile.name} draws d${density}`, async ({ page, browserName }) => {
        test.skip(browserName !== "chromium", "FPS/memory sampled on Chromium");
        await page.setViewportSize({
          width: profile.width,
          height: profile.height,
        });
        if (profile.cpuThrottle > 1) {
          const client = await page.context().newCDPSession(page);
          await client.send("Emulation.setCPUThrottlingRate", {
            rate: profile.cpuThrottle,
          });
        }

        await page.goto(`/?phase4a=d${density}`);
        const canvas = page.getByTestId("meadow-canvas");
        await canvas.waitFor();
        await expect(canvas).toHaveAttribute(
          "data-instance-count",
          String(density),
        );
        await expect(canvas).toHaveAttribute(
          "data-max-visible",
          String(density),
        );
        await page.waitForTimeout(1200);

        const fps = await measureFps(page);
        const memory = await page.evaluate(() => {
          const perf = performance as Performance & {
            memory?: { usedJSHeapSize: number };
          };
          return perf.memory?.usedJSHeapSize ?? null;
        });

        await page.mouse.move(120, 120);
        const t0 = Date.now();
        await page.getByRole("button", { name: "Settings" }).click();
        await page.getByRole("heading", { name: "Settings" }).waitFor({
          timeout: 5000,
        });
        const interactMs = Date.now() - t0;

        const crowding = await page.evaluate(() => {
          const frame = document.querySelector(
            "[data-testid='meadow-viewport']",
          );
          const rect = frame?.getBoundingClientRect();
          return {
            frameW: rect?.width ?? 0,
            frameH: rect?.height ?? 0,
          };
        });

        const row = {
          profile: profile.name,
          density,
          fps: Number(fps.toFixed(1)),
          heapMb:
            memory == null ? null : Number((memory / 1048576).toFixed(1)),
          interactMs,
          crowding,
        };
        await test.info().attach("metrics.json", {
          body: JSON.stringify(row, null, 2),
          contentType: "application/json",
        });
        const prev = fs.existsSync(METRICS_PATH)
          ? (JSON.parse(fs.readFileSync(METRICS_PATH, "utf8")) as unknown[])
          : [];
        prev.push(row);
        fs.mkdirSync(path.dirname(METRICS_PATH), { recursive: true });
        fs.writeFileSync(METRICS_PATH, JSON.stringify(prev, null, 2));

        expect(fps).toBeGreaterThan(1);
        if (profile.cpuThrottle === 1) {
          expect(interactMs).toBeLessThan(2500);
        }
      });
    }
  }
});
