const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const swaggerUi = require("swagger-ui-express");

const { env } = require("./config/env");
const logger = require("./utils/logger");
const sanitize = require("./middleware/sanitize");
const { verifyCsrf } = require("./middleware/csrf");
const { apiLimiter } = require("./middleware/rateLimiters");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const apiRoutes = require("./routes");
const openapi = require("./docs/openapi");

const app = express();

// Number of proxies in front of the API (Render = 1; Vercel rewrite → Render = 2).
app.set("trust proxy", Number(process.env.TRUST_PROXY) || 1);
app.disable("x-powered-by");

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(
  cors({
    origin(origin, cb) {
      // Allow same-origin tools (curl, Postman, health checks) and configured clients.
      if (!origin || env.CLIENT_URLS.includes(origin)) return cb(null, true);
      return cb(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "X-CSRF-Token"],
  })
);
app.use(express.json({ limit: "200kb" }));
app.use(express.urlencoded({ extended: false, limit: "200kb" }));
app.use(cookieParser());
app.use(sanitize);

if (!env.isTest) {
  app.use((req, res, next) => {
    const start = Date.now();
    res.on("finish", () => logger.debug(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`));
    next();
  });
}

app.get("/", (_req, res) => res.json({ success: true, message: "SkillConnect API", docs: "/api/docs", health: "/api/v1/health" }));
app.get("/health", (_req, res) => res.redirect(307, "/api/v1/health"));
app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(openapi, { customSiteTitle: "SkillConnect API" }));
app.use("/api/v1", apiLimiter, verifyCsrf, apiRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
