import { defineConfig, mergeConfig } from "vite";
import { customerDeliveryLoads, deliveryTableRow } from "../shared/deliveryArizona.js";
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
          if (!/^\d{5}$/.test(zip) || !deliveryTableRow(zip) || loads.length !== 1 || loads[0].loadCount !== 1) throw new Error();
          const query = new URLSearchParams({ zip, truck: loads[0].truck, rough: roughAccess ? "1" : "0" });
          const rate = await fetch("https://www.organicsoilwholesale.com/api/quote/trucking?" + query, { signal: AbortSignal.timeout(8000) });
          res.statusCode = rate.status;
          res.end(JSON.stringify(await rate.json()));
        } catch {
          res.statusCode = 400;
          res.end(JSON.stringify({ error: "Local preview supports one load and a listed Arizona ZIP." }));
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
