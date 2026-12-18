import { expect, test } from "@playwright/test";

const TARGET_RATIO = 16 / 9;
const RATIO_TOLERANCE = 0.04;

const viewports = [
  { name: "phone-360x800", width: 360, height: 800 },
  { name: "phone-390x844", width: 390, height: 844 },
  { name: "phone-430x932", width: 430, height: 932 },
  { name: "phone-land-844x390", width: 844, height: 390 },
  { name: "tablet-768x1024", width: 768, height: 1024 },
  { name: "tablet-land-1024x768", width: 1024, height: 768 },
  { name: "laptop-1366x768", width: 1366, height: 768 },
  { name: "desktop-1920x1080", width: 1920, height: 1080 },
] as const;

test.describe("meadow scene aspect ratio", () => {
  for (const vp of viewports) {
    test(`${vp.name} keeps ~16:9 scene frame`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/");
      await page.locator("[data-testid='meadow-viewport']").waitFor();
      await page.waitForTimeout(400);

      const measure = await page.evaluate(() => {
        const shell = document.querySelector("[data-testid='classroom-shell']");
        const frame = document.querySelector("[data-testid='meadow-viewport']");
        const canvas = frame?.querySelector("canvas");
        const shellRect = shell?.getBoundingClientRect();
        const frameRect = frame?.getBoundingClientRect();
        const canvasRect = canvas?.getBoundingClientRect();
        const ratio = (r: DOMRect | undefined) =>
          r && r.height > 0 ? r.width / r.height : 0;
        return {
          frameRatio: ratio(frameRect ?? undefined),
          canvasRatio: ratio(canvasRect ?? undefined),
          frameW: frameRect?.width ?? 0,
          frameH: frameRect?.height ?? 0,
          shellW: shellRect?.width ?? 0,
          shellH: shellRect?.height ?? 0,
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        };
      });

      const portraitPhone = vp.height > vp.width && vp.width <= 900;

      expect(measure.frameW).toBeGreaterThan(100);
      expect(measure.frameH).toBeGreaterThan(100);
      expect(Math.abs(measure.frameRatio - TARGET_RATIO)).toBeLessThan(
        RATIO_TOLERANCE,
      );
      expect(Math.abs(measure.canvasRatio - TARGET_RATIO)).toBeLessThan(
        RATIO_TOLERANCE,
      );
      // No horizontal page overflow from the classroom chrome.
      expect(measure.scrollWidth).toBeLessThanOrEqual(measure.clientWidth + 1);

      if (portraitPhone) {
        // Contain: frame fits inside the shell (letterbox OK).
        expect(measure.frameW).toBeLessThanOrEqual(measure.shellW + 1);
        expect(measure.frameH).toBeLessThanOrEqual(measure.shellH + 1);
      } else {
        // Cover: frame fills the shell (may extend past one axis and crop).
        expect(measure.frameW + 1).toBeGreaterThanOrEqual(measure.shellW);
        expect(measure.frameH + 1).toBeGreaterThanOrEqual(measure.shellH);
      }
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

  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(300);
  await expect(shell).toHaveAttribute("data-responsive-probe", "keep");

  const ratio = await page.evaluate(() => {
    const frame = document.querySelector("[data-testid='meadow-viewport']");
    const r = frame?.getBoundingClientRect();
    return r && r.height ? r.width / r.height : 0;
  });
  expect(Math.abs(ratio - TARGET_RATIO)).toBeLessThan(RATIO_TOLERANCE);
});
