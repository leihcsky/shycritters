import { expect, test } from "@playwright/test";

const TARGET_RATIO = 16 / 9;
const RATIO_TOLERANCE = 0.04;

const portraitPhones = [
  { name: "phone-360x800", width: 360, height: 800 },
  { name: "phone-390x844", width: 390, height: 844 },
  { name: "phone-430x932", width: 430, height: 932 },
] as const;

const landscapeDesktops = [
  { name: "phone-land-844x390", width: 844, height: 390 },
  { name: "tablet-land-1024x768", width: 1024, height: 768 },
  { name: "laptop-1366x768", width: 1366, height: 768 },
  { name: "desktop-1920x1080", width: 1920, height: 1080 },
] as const;

test.describe("portrait phone letterbox", () => {
  for (const vp of portraitPhones) {
    test(`${vp.name} uses a ~16:9 contained scene frame`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/");
      await page.locator("[data-testid='meadow-viewport']").waitFor();
      await page.waitForTimeout(400);

      const measure = await page.evaluate(() => {
        const shell = document.querySelector("[data-testid='classroom-shell']");
        const frame = document.querySelector("[data-testid='meadow-viewport']");
        const shellRect = shell?.getBoundingClientRect();
        const frameRect = frame?.getBoundingClientRect();
        const ratio = (r: DOMRect | undefined) =>
          r && r.height > 0 ? r.width / r.height : 0;
        return {
          frameRatio: ratio(frameRect ?? undefined),
          frameW: frameRect?.width ?? 0,
          frameH: frameRect?.height ?? 0,
          shellW: shellRect?.width ?? 0,
          shellH: shellRect?.height ?? 0,
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        };
      });

      expect(Math.abs(measure.frameRatio - TARGET_RATIO)).toBeLessThan(
        RATIO_TOLERANCE,
      );
      expect(measure.frameW).toBeLessThanOrEqual(measure.shellW + 1);
      expect(measure.frameH).toBeLessThan(measure.shellH - 40);
      expect(measure.scrollWidth).toBeLessThanOrEqual(measure.clientWidth + 1);
    });
  }
});

test.describe("desktop / landscape fill shell", () => {
  for (const vp of landscapeDesktops) {
    test(`${vp.name} fills the shell like pre-responsive PC`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/");
      await page.locator("[data-testid='meadow-viewport']").waitFor();
      await page.waitForTimeout(400);

      const measure = await page.evaluate(() => {
        const shell = document.querySelector("[data-testid='classroom-shell']");
        const frame = document.querySelector("[data-testid='meadow-viewport']");
        const shellRect = shell?.getBoundingClientRect();
        const frameRect = frame?.getBoundingClientRect();
        return {
          frameW: frameRect?.width ?? 0,
          frameH: frameRect?.height ?? 0,
          shellW: shellRect?.width ?? 0,
          shellH: shellRect?.height ?? 0,
          top: frameRect?.top ?? 0,
          shellTop: shellRect?.top ?? 0,
        };
      });

      expect(Math.abs(measure.frameW - measure.shellW)).toBeLessThan(2);
      expect(Math.abs(measure.frameH - measure.shellH)).toBeLessThan(2);
      expect(Math.abs(measure.top - measure.shellTop)).toBeLessThan(2);
    });
  }
});

test("SEO article remains reachable on a phone viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const h1 = page.getByRole("heading", {
    level: 1,
    name: /Free Classroom Noise Meter/i,
  });
  await h1.scrollIntoViewIfNeeded();
  await expect(h1).toBeVisible();
  await expect(page.getByRole("heading", { name: /FAQ/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /Privacy/i }).first()).toBeVisible();
});

test("orientation change does not remount the classroom shell", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const shell = page.locator("[data-testid='classroom-shell']");
  await shell.waitFor();
  await shell.evaluate((node) => {
    node.setAttribute("data-responsive-probe", "keep");
  });

  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.waitForTimeout(300);
  await expect(shell).toHaveAttribute("data-responsive-probe", "keep");

  const filled = await page.evaluate(() => {
    const shellNode = document.querySelector("[data-testid='classroom-shell']");
    const frame = document.querySelector("[data-testid='meadow-viewport']");
    const sr = shellNode?.getBoundingClientRect();
    const fr = frame?.getBoundingClientRect();
    return {
      matchW: Math.abs((fr?.width ?? 0) - (sr?.width ?? 0)) < 2,
      matchH: Math.abs((fr?.height ?? 0) - (sr?.height ?? 0)) < 2,
    };
  });
  expect(filled.matchW).toBe(true);
  expect(filled.matchH).toBe(true);
});
