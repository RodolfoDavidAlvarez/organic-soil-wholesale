import { defineConfig, mergeConfig } from "vite";
import { ARIZONA_DELIVERY_VERSION, customerDeliveryLoads, deliveryLoadCents, deliveryTableRow } from "../shared/deliveryArizona.js";
import base from "./vite.config";

// Local design preview: public reads work; commerce/form writes stay disabled.
export default mergeConfig(base, defineConfig({
  plugins: [{
    name: "local-design-preview",
    transformIndexHtml(html) {
      return html
        .replace(/<script>\s*window\.dataLayer[\s\S]*?<\/script>/, "")
        .replace(/<noscript>[\s\S]*?googletagmanager[\s\S]*?<\/noscript>/g, "")
        .replace('<meta name="robots" content="index, follow" />', '<meta name="robots" content="noindex,nofollow" />');
    },
    configureServer(server) {
      // Match the production static sample page rewrite, including selection parameters.
      server.middlewares.use((req, _res, next) => {
        req.url = req.url?.replace(/^\/(free-sample|sample-feedback)(?=\?|$)/, "/$1.html");
        next();
      });
      // Preview truck selection against the read-only rate endpoint. Never forward cart data.
      server.middlewares.use(async (req, res, next) => {
        if (req.method !== "POST" || req.url !== "/api/quote/trucking") return next();
        res.setHeader("Content-Type", "application/json");
        try {
          let body = "";
          for await (const chunk of req) {
            body += chunk;
            if (body.length > 32768) throw new Error();
          }
          const { items, zip, roughAccess } = JSON.parse(body);
          const loads = customerDeliveryLoads(items);
          if (!/^\d{5}$/.test(zip) || !deliveryTableRow(zip) || !loads.length) {
            res.statusCode = 400;
            return res.end(JSON.stringify({ error: "Enter a listed Arizona ZIP for this preview." }));
          }
          const rates = await Promise.all(loads.map(async ({ truck }) => {
            const query = new URLSearchParams({ zip, truck, rough: roughAccess ? "1" : "0" });
            const rate = await fetch("https://www.organicsoilwholesale.com/api/quote/trucking?" + query, { signal: AbortSignal.timeout(8000) });
            return { status: rate.status, quote: await rate.json() };
          }));
          const issue = rates.find(({ status }) => status !== 200);
          if (issue) {
            res.statusCode = issue.status;
            return res.end(JSON.stringify(issue.quote));
          }
          const priced = loads.map(({ truck, loadCount }, i) => {
            const { quote } = rates[i];
            if (quote.truck !== truck || !Number.isSafeInteger(quote.costCents) || !Number.isSafeInteger(loadCount) || loadCount < 1) throw new Error();
            const costCents = deliveryLoadCents({ items, zip, truck, loadCount, rateCents: quote.costCents, roughAccess });
            return { truck, label: quote.truckLabel, loadCount, costCents };
          });
          const first = rates[0].quote;
          const costCents = priced.reduce((sum, line) => sum + line.costCents, 0);
          res.end(JSON.stringify({
            ...first, pricingVersion: ARIZONA_DELIVERY_VERSION, costCents, costDollars: costCents / 100,
            truckLabel: priced.map(line => line.label).join(" + "),
            split: priced.length > 1 ? "mixed" : null, loads: priced,
            breakdown: { ...first.breakdown, loadCount: priced.reduce((sum, line) => sum + line.loadCount, 0) },
          }));
        } catch {
          res.statusCode = 400;
          res.end(JSON.stringify({ error: "Couldn’t check this load. Please try again or call for delivery pricing." }));
        }
      });
      server.middlewares.use((req, res, next) => {
        if (req.url?.startsWith("/api/") && !["GET", "HEAD"].includes(req.method || "GET")) {
          res.statusCode = 409;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: "This local design preview does not submit orders or forms." }));
          return;
        }
        next();
      });
    },
  }],
  server: {
    host: "127.0.0.1", port: 5188, strictPort: true,
    proxy: { "/api": { target: "https://www.organicsoilwholesale.com", changeOrigin: true } },
    fs: { allow: [new URL("..", import.meta.url).pathname, "/Users/rodolfoalvarez/Documents/Soil Seed and Water"] },
  },
}));
