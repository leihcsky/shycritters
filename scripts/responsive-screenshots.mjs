/**
 * Capture classroom shell screenshots across target viewports.
 * Usage: node scripts/responsive-screenshots.mjs <before|after> [baseUrl]
 */
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const label = process.argv[2] === "before" ? "before" : "after";
const baseUrl = process.argv[3] || "http://127.0.0.1:3000/";
const outDir = path.join("docs", "responsive-screenshots", label);

const viewports = [
  { name: "phone-360x800", width: 360, height: 800 },
  { name: "phone-390x844", width: 390, height: 844 },
  { name: "phone-430x932", width: 430, height: 932 },
  { name: "phone-land-844x390", width: 844, height: 390 },
  { name: "tablet-768x1024", width: 768, height: 1024 },
  { name: "tablet-land-1024x768", width: 1024, height: 768 },
  { name: "laptop-1366x768", width: 1366, height: 768 },
  { name: "desktop-1920x1080", width: 1920, height: 1080 },
];

fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const metrics = [];

for (const vp of viewports) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.waitForTimeout(800);

  const shell = page.locator("[data-testid='classroom-shell']");
  const viewportEl = page.locator("[data-testid='meadow-viewport']");
  await shell.waitFor({ state: "visible" });

  const measure = await page.evaluate(() => {
    const shellNode = document.querySelector("[data-testid='classroom-shell']");
    const frame = document.querySelector("[data-testid='meadow-viewport']");
    const canvas = frame?.querySelector("canvas");
    const shellRect = shellNode?.getBoundingClientRect();
    const frameRect = frame?.getBoundingClientRect();
    const canvasRect = canvas?.getBoundingClientRect();
    const ratio = (r) => (r && r.height ? r.width / r.height : null);
    return {
      shell: shellRect
        ? { w: shellRect.width, h: shellRect.height, ratio: ratio(shellRect) }
        : null,
      frame: frameRect
        ? { w: frameRect.width, h: frameRect.height, ratio: ratio(frameRect) }
        : null,
      canvas: canvasRect
        ? {
            w: canvasRect.width,
            h: canvasRect.height,
            ratio: ratio(canvasRect),
          }
        : null,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    };
  });
  metrics.push({ viewport: vp.name, ...measure });

  await shell.screenshot({
    path: path.join(outDir, `${vp.name}-empty.png`),
  });

  // Multi-creature preview via Settings → Show all animals
  const settingsBtn = page.getByRole("button", { name: /^Settings$/i });
  if (await settingsBtn.count()) {
    await settingsBtn.first().click();
    await page.waitForTimeout(200);
    const preview = page.getByRole("button", {
      name: /Show all animals|Clear preview/i,
    });
    if (await preview.count()) {
      const labelText = await preview.first().innerText();
      if (/Show all animals/i.test(labelText)) {
        await preview.first().click();
        await page.waitForTimeout(900);
      }
      await shell.screenshot({
        path: path.join(outDir, `${vp.name}-preview.png`),
      });
      await page.locator("[data-testid='classroom-shell']").evaluate(() => {});
      // Capture settings panel state
      await shell.screenshot({
        path: path.join(outDir, `${vp.name}-settings.png`),
      });
      if (/Clear preview|Show all/i.test(await preview.first().innerText())) {
        // leave preview on for visual density check
      }
    }
  }

  await context.close();
}

fs.writeFileSync(
  path.join(outDir, "metrics.json"),
  JSON.stringify({ label, baseUrl, capturedAt: new Date().toISOString(), metrics }, null, 2),
);

await browser.close();
console.log(`Wrote ${label} screenshots to ${outDir}`);
