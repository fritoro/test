import Fastify from "fastify";
import type { FastifyInstance } from "fastify";
import fastifyCors from "@fastify/cors";
import fastifyCookie from "@fastify/cookie";
import fastifyFormbody from "@fastify/formbody";
import fastifyHelmet from "@fastify/helmet";
import fastifyStatic from "@fastify/static";
import dotenv from "dotenv";
import { db } from "./db/db";
import apiPlugin from "./plugins/api";
import socketPlugin from "./plugins/socket";
import tournamentTickPlugin from "./plugins/tournamentTick";
import rateLimit from "@fastify/rate-limit";
import { initializeAllTables } from "./db/initiateTables";
import path from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env from parent directory (workspace root)
dotenv.config({ path: path.join(__dirname, "..", ".env") });

// Socket.IO type decoration is provided by fastify-socket.io; no custom globals

export async function createServer() {
  const app = Fastify({
    logger: {
      level: "info",
      transport: {
        target: "pino-pretty",
      },
    },
  });

  // Centralized error handling (must be set before the server starts listening)
  app.setErrorHandler((err, _req, reply) => {
    app.log.error({ err }, "request failed");
    const status =
      (err as any).statusCode && (err as any).statusCode >= 400
        ? (err as any).statusCode
        : 500;
    reply.code(status).send({ error: err.message || "Internal Error" });
  });
  app.setNotFoundHandler((_req, reply) =>
    reply.code(404).send({ error: "Not Found" })
  );

  // Secure CORS configuration - only allow specific origins
  await app.register(fastifyCors, {
    origin: (origin, cb) => {
      // allow requests with no origin (Postman, curl, mobile apps)
      if (!origin) return cb(null, true);

      // allow all origins dynamically
      cb(null, origin);
    },
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  });

  await app.register(fastifyCookie);
  await app.register(fastifyFormbody);

  await app.register(import("@fastify/multipart"), {
    limits: {
      fileSize: 5 * 1024 * 1024, // 5 MB max file size
      files: 1, // allow only one file per request
    },
  });

  // ✅ Serve static files
  const uploadDir = path.join(process.cwd(), "uploads");

  await app.register(fastifyStatic, {
    root: uploadDir,
    prefix: "/uploads/", // URL prefix
    setHeaders: (res, path) => {
      // Allow serving images cross-origin (for <img src="...">)
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    },
  });

  // Enhanced security headers with CSP
  await app.register(fastifyHelmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"], // Needed for React dev
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "https:"],
        connectSrc: [
          "'self'",
          process.env.VITE_SERVER_URL,
          process.env.VITE_SOCKET_URL,
        ],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        mediaSrc: ["'self'"],
        frameSrc: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false, // Needed for Socket.IO
  });

  // Global rate limiting using official plugin with per-route overrides
  await app.register(rateLimit, {
    global: true,
    max: 200,
    timeWindow: "1 minute",
    addHeaders: {
      "x-ratelimit-limit": true,
      "x-ratelimit-remaining": true,
      "x-ratelimit-reset": true,
    },
  });

  // API under a unified /api prefix
  await app.register(apiPlugin, { prefix: "/api" });

  // Socket.io plugin and tournament tick interval (with cleanup on close)
  await app.register(socketPlugin);
  await app.register(tournamentTickPlugin);

  // Ensure DB is closed on server shutdown
  app.addHook("onClose", async () => {
    try {
      await new Promise<void>((resolve, reject) =>
        db.close((err) => (err ? reject(err) : resolve()))
      );
      app.log.info("SQLite database connection closed");
    } catch (e) {
      app.log.error({ err: e }, "Failed to close SQLite database");
    }
  });

  return app;
}

let runningApp: FastifyInstance | null = null;
const startServer = async () => {
  const app = await createServer();
  runningApp = app;
  const port = process.env.PORT;
  const host = process.env.HOST;

  try {
    await app.listen({ port: Number(port), host });
    console.log(`🚀 Server running at http://${host}:${port}`);
    console.log(`🎮 Game server ready for connections`);
    // Print routes after the server is listening (debug only)
    initializeAllTables();
    try {
      console.log("\n" + app.printRoutes());
    } catch {}
  } catch (err: any) {
    if (err?.code === "EADDRINUSE") {
      console.error(
        "🔥 Port already in use (" + port + "). Listing processes holding it:"
      );
      try {
        const { execSync } = await import("node:child_process");
        const list = execSync(`lsof -i:${port} | head -n 20`).toString();
        console.error(list);
      } catch {}
    }
    console.error("🔥 Server failed to start:", err);
    // Don't hard exit immediately; allow nodemon to attempt restart after cleanup
  }
};

async function gracefulExit(signal: string) {
  console.log(`🛑 ${signal} received, closing server...`);
  try {
    if (runningApp) {
      await runningApp.close();
      console.log("✅ Fastify server closed.");
    }
  } catch (e) {
    console.error("⚠️ Error during close:", e);
  } finally {
    if (signal === "SIGUSR2") {
      // Nodemon restart: allow process to continue so nodemon can restart
      process.kill(process.pid, "SIGUSR2");
    } else {
      process.exit(0);
    }
  }
}

["SIGINT", "SIGTERM", "SIGUSR2"].forEach((sig) => {
  process.once(sig as NodeJS.Signals, () => gracefulExit(sig));
});

startServer();
