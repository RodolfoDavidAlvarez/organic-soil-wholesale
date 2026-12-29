import express, { type Request, Response, NextFunction } from "express";
import { setupVite, serveStatic, log } from "./vite.js";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

// Load environment variables from server/.env
dotenv.config({ path: path.join(path.dirname(fileURLToPath(import.meta.url)), ".env") });

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();

const RAW_WEBHOOK_PATHS = new Set([
  "/api/resend/webhook",
  "/api/shopify/unsubscribe-webhook",
  "/api/webhooks/shopify-customers",
]);

function isRawWebhookPath(path: string) {
  return RAW_WEBHOOK_PATHS.has(path);
}

// Apply JSON middleware to all routes except uploads and signed webhooks.
// Increase limit to 50MB to handle base64 encoded images and audio
app.use((req, res, next) => {
  if (req.path.startsWith("/api/admin/uploads")) {
    // Skip JSON parsing for upload routes
    next();
  } else if (isRawWebhookPath(req.path)) {
    express.raw({ type: "*/*", limit: "2mb" })(req, res, (err) => {
      if (err) return next(err);
      (req as any).rawBody = Buffer.isBuffer(req.body) ? req.body.toString("utf8") : String(req.body || "");
      next();
    });
  } else {
    express.json({ limit: '50mb' })(req, res, next);
  }
});

app.use((req, res, next) => {
  if (isRawWebhookPath(req.path)) return next();
  express.urlencoded({ extended: false, limit: '50mb' })(req, res, next);
});

// Trust proxy for Vercel deployment
app.set("trust proxy", 1);


app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

async function startServer() {
  // Load routes only after server/.env has been applied. ESM static imports
  // otherwise initialize Supabase clients before environment setup runs.
  const { registerRoutes } = await import("./routes/index.js");

  // Register routes and get the HTTP server
  const server = await registerRoutes(app);

  // Setup Vite in development mode
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  }

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    res.status(status).json({ message });
  });

  if (process.env.NODE_ENV === "production") {
    const publicPath = process.env.VERCEL ? path.join(__dirname, "../../dist/public") : path.join(__dirname, "../dist/public");

    // Serve static files from the public directory
    app.use(express.static(publicPath));

    // Serve assets with proper caching headers
    app.use(
      "/assets",
      express.static(path.join(publicPath, "assets"), {
        maxAge: "1y",
        immutable: true,
      })
    );

    // Handle all other routes by serving index.html
    app.get("*", (req, res, next) => {
      if (!req.path.startsWith("/api")) {
        res.sendFile(path.join(publicPath, "index.html"));
      } else {
        next();
      }
    });
  }

  // Start the server
  const PORT = process.env.PORT || 3000;
  server.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}

startServer().catch(console.error);

export default app;
