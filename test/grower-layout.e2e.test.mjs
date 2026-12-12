// Run against the local app with the same preview and Playwright setup as sample-program.e2e.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const preview = process.env.OSW_SAMPLE_PREVIEW;
test(
  "grower pages keep pricing aligned and application photos accessible",
  { skip: !preview },
  async (t) => {
    const { origin, hostname } = new URL(preview);
    assert.equal(hostname, "127.0.0.1");
    const { chromium } = createRequire(import.meta.url)("playwright");
    const browser = await chromium.launch({
      channel: "chrome",
      headless: true,
    });
    t.after(() => browser.close());
    const page = await browser.newPage({ serviceWorkers: "block" });
    page.setDefaultTimeout(10000);
    await page.route("**/*", (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (
        url.origin !== origin ||
        (req.method() !== "GET" && url.pathname !== "/api/quote/trucking")
      )
        return route.abort();
      return route.continue();
    });
    const order = page.locator("#bulk-order");
    const lead = page.locator(".grower-intro-copy");
    async function checkLayout(width) {
      await page.setViewportSize({ width, height: 950 });
      await page.evaluate(() => document.fonts.ready);
      const left = await lead.boundingBox(),
        right = await order.boundingBox();
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (width >= 1024) assert(Math.abs(left.y - right.y) < 5);
      else assert(left.y + left.height <= right.y);
      const photo = lead.locator("button img").first();
      const proportions = await photo.evaluate(async (img) => {
        await img.decode();
        return Math.abs(
          img.clientHeight -
            (img.clientWidth * img.naturalHeight) / img.naturalWidth,
        );
      });
      assert(
        proportions < 2,
        "The entire application photo must remain visible",
      );
      const sample = order.getByRole("link", { name: /Request a sample/ });
      const params = new URL(await sample.getAttribute("href"), origin)
        .searchParams;
      assert(params.get("product") && params.get("volume"));
      assert((await sample.boundingBox()).height >= 44);
    }
    for (const slug of [
      "bulk-dairy-compost",
      "bulk-worm-castings",
      "premium-mulch",
    ]) {
      await page.goto(origin + "/" + slug);
      await order.waitFor();
      const photo = lead.getByRole("button", { name: /Expand photo/ }).first();
      const alt = await photo.locator("img").getAttribute("alt");
      assert(alt);
      await photo.click();
      const enlarged = page.getByRole("dialog");
      await enlarged.getByText(alt, { exact: true }).waitFor();
      await enlarged.locator("img").evaluate((img) => img.decode());
      await page.keyboard.press("Escape");
      for (const width of [390, 1280]) await checkLayout(width);
      await order.getByLabel(/Delivery ZIP/i).fill("85009");
      await order.getByRole("button", { name: "Get price" }).click();
      await order.getByRole("button", { name: /and check out/ }).waitFor();
      for (const width of [1280, 390]) await checkLayout(width);
    }
    await page.route("**/growers/*.webp", (route) => route.abort());
    for (const slug of [
      "bulk-dairy-compost",
      "bulk-worm-castings",
      "premium-mulch",
    ]) {
      await page.goto(origin + "/" + slug);
      await lead
        .getByRole("button", { name: /Expand photo/ })
        .first()
        .waitFor();
      await lead.locator("button img").first().waitFor();
      await page.waitForFunction(() => {
        const img = document.querySelector(".grower-intro-copy button img");
        return img?.naturalWidth > 0 && !img.src.includes("/growers/");
      });
      await lead
        .locator("button img")
        .first()
        .evaluate((img) => img.decode());
    }
  },
);
