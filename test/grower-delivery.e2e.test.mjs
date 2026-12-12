// Local design preview only. No order, analytics or payment requests.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolveV5CartPricing } from "../shared/oswPricing.js";

const preview = process.env.OSW_SAMPLE_PREVIEW;
const quotePath = "/api/quote/trucking";
const existing = {
  ...resolveV5CartPricing({ productId: 1001, format: "Dump Truck (6 tons)" }),
  productSlug: "mikeys-worm-poop",
  quantity: 1,
  mode: "pay",
};
const cartQuantity = (page) =>
  page.evaluate(() =>
    JSON.parse(localStorage.getItem("osw-quote-cart") || "[]").reduce(
      (sum, line) => sum + line.quantity,
      0,
    ),
  );

test("grower delivery controls", { skip: !preview }, async (t) => {
  const { origin, hostname } = new URL(preview);
  assert.equal(hostname, "127.0.0.1");
  const { chromium } = createRequire(import.meta.url)("playwright");
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  t.after(() => browser.close());
  async function open(t, width, seed = false) {
    const mobile = width < 500;
    const page = await browser.newPage({
      serviceWorkers: "block",
      viewport: { width, height: mobile ? 812 : 960 },
      isMobile: mobile,
      hasTouch: mobile,
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    t.after(async () => {
      await page.close();
      assert.deepEqual(errors, []);
    });
    page.setDefaultTimeout(10000);
    await page.route("**/*", (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (
        url.origin !== origin ||
        (req.method() !== "GET" && url.pathname !== quotePath)
      )
        return route.abort();
      return route.continue();
    });
    if (seed)
      await page.addInitScript((line) => {
        if (localStorage.getItem("osw-quote-cart") !== null) return;
        localStorage.setItem("osw-quote-cart", JSON.stringify([line]));
        localStorage.setItem(
          "osw-delivery-draft",
          JSON.stringify({
            zip: "85339",
            roughAccess: false,
            semiAccess: true,
            quote: null,
          }),
        );
      }, existing);
    await page.goto(origin + "/bulk-worm-castings");
    const order = page.locator("#bulk-order");
    const button = (name) =>
      order.getByRole("button", { name, exact: typeof name === "string" });
    const zip = order.getByLabel(/Delivery ZIP/);
    const price = button("Get price");
    const getQuote = async (action) => {
      const response = page.waitForResponse(
        (r) => new URL(r.url()).pathname === quotePath,
      );
      await action();
      const res = await response;
      assert.equal(res.status(), 200);
      return res.json();
    };
    await button(/^Dump truck/).click();
    return { page, order, button, zip, price, getQuote };
  }

  for (const width of [390, 1365]) {
    await t.test(
      "saved dump truck stays single at checkout and extra loads are explicit at " +
        width,
      async (t) => {
        const { page, order, button, price, getQuote } = await open(
          t,
          width,
          true,
        );
        await order
          .getByText("Cart total with delivery $1,889", { exact: false })
          .waitFor();
        assert.equal(await cartQuantity(page), 1);
        for (let i = 0; i < 3; i++) {
          const data = await getQuote(() => price.click());
          assert.equal(data.costCents, 42500);
          await order
            .getByText("Price unchanged", { exact: false })
            .first()
            .waitFor();
          assert.equal(await cartQuantity(page), 1);
        }
        const extra = await getQuote(() => button("Add a load").click());
        assert.equal(extra.costCents, 85000);
        await order
          .getByText("Cart total with delivery $3,778", { exact: false })
          .waitFor();
        assert.match(await order.innerText(), /2 × \$425/);
        assert.equal(await cartQuantity(page), 1);
        if (width === 390) {
          await button("Remove a load").click();
          await button("Check out with current cart").click();
        } else {
          await button(/Add 1 more load and check out/).click();
        }
        await page.waitForURL(/checkout/);
        await page
          .getByText("Delivery cost", { exact: false })
          .first()
          .waitFor();
        await page
          .getByText(width === 390 ? "$1,889.00" : "$3,778.00", { exact: true })
          .first()
          .waitFor();
        if (width === 1365)
          await page
            .getByText(/2 × \$425/)
            .first()
            .waitFor();
        assert.equal(await cartQuantity(page), width === 390 ? 1 : 2);
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
      },
    );
  }

  await t.test(
    "totes switch truck and price both ways, including the Prescott exception",
    async (t) => {
      const { page, order, button, price, zip, getQuote } = await open(t, 390);
      await button(/^Tote/).click();
      await zip.fill("85339");
      const single = await getQuote(() => price.click());
      assert.equal(single.truck, "lift_gate");
      assert.equal(single.costCents, 15000);
      const pair = await getQuote(() => button("Add a tote").click());
      assert.equal(pair.truck, "flatbed_moffett");
      assert.equal(pair.costCents, 75000);
      await zip.fill("86301");
      assert.equal((await getQuote(() => price.click())).costCents, 40000);
      await order
        .getByText("Your delivered total $1,198", { exact: false })
        .waitFor();
      const back = await getQuote(() => button("Remove a tote").click());
      assert.equal(back.truck, "lift_gate");
      assert.equal(back.costCents, 39000);
      await button("Add 1 tote and check out").click();
      await page.waitForURL(/checkout/);
      await page.getByText("$789.00", { exact: true }).first().waitFor();
      assert.equal(await cartQuantity(page), 1);
    },
  );

  await t.test(
    "ZIP errors, retry, Enter, access and rapid quote changes",
    async (t) => {
      const { page, order, button, price, zip, getQuote } = await open(t, 375);
      const checkout = button(/and check out/);
      await zip.fill("853");
      await price.click();
      await order
        .getByRole("alert")
        .getByText(/5-digit/)
        .waitFor();
      await zip.fill("00000");
      await price.click();
      await order
        .getByRole("alert")
        .getByText(/Arizona ZIP/)
        .waitFor();
      await zip.fill("85339");
      const first = await getQuote(() => zip.press("Enter"));
      assert.equal(first.costCents, 42500);
      await checkout.waitFor();
      for (const response of [
        { status: 503, json: { error: "Rate service unavailable" } },
        { status: 200, json: { costCents: 10 } },
      ]) {
        await page.route("**" + quotePath, (r) => r.fulfill(response), {
          times: 1,
        });
        await price.click();
        await order.getByRole("alert").waitFor();
        assert.equal(await checkout.count(), 0);
        assert.equal((await getQuote(() => price.click())).costCents, 42500);
        await checkout.waitFor();
      }
      const rough = order.getByLabel(/Hard to reach/);
      assert.equal((await getQuote(() => rough.check())).costCents, 51000);
      await order.getByText(/20% site access/).waitFor();
      assert.equal((await getQuote(() => rough.uncheck())).costCents, 42500);
      await checkout.waitFor();
      // Hold the old response until after the customer changes ZIPs.
      const started = Promise.withResolvers(),
        release = Promise.withResolvers();
      await page.route(
        "**" + quotePath,
        async (r) => {
          started.resolve();
          await release.promise;
          await r.fulfill({ status: 200, json: first }).catch(() => {});
        },
        { times: 1 },
      );
      await price.click();
      await started.promise;
      assert(await price.isDisabled());
      assert(await checkout.isDisabled());
      await zip.fill("85009");
      assert.equal(await checkout.count(), 0);
      assert.equal((await getQuote(() => price.click())).costCents, 37500);
      release.resolve();
      await order
        .getByText("Your delivered total $1,839", { exact: false })
        .waitFor();
      assert.equal(
        (await getQuote(() => button(/^Walking floor/).click())).costCents,
        75000,
      );
      await order
        .getByText("Your delivered total $5,550", { exact: false })
        .waitFor();
      assert.equal(await cartQuantity(page), 0);
    },
  );
});
