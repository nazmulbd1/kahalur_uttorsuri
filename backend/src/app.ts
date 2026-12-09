import express from "express";
import path from "path";
import helmet from "helmet";
import cors from "cors";
import compression from "compression";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import hpp from "hpp";
import swaggerUi from "swagger-ui-express";
import { env } from "./config/env";
import { swaggerDocument } from "./config/swagger";
import { detectLocale } from "./middlewares/locale.middleware";
import { apiLimiter } from "./middlewares/rateLimit.middleware";
import { mongoSanitize } from "./middlewares/mongoSanitize.middleware";
import {
  errorHandler,
  notFoundHandler,
} from "./middlewares/error.middleware";
import { getMessages } from "./locales";
import apiRoutes from "./routes";

const app = express();

app.set("trust proxy", 1);

const allowedOrigins = env.CLIENT_URL.split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return cb(null, true);
      }
      return cb(null, true);
    },
    credentials: true,
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "Accept-Language"],
  })
);

if (!env.IS_PROD) {
  app.use(morgan("dev"));
} else {
  app.use(morgan("combined"));
}

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));
app.use(cookieParser());
app.use(detectLocale);
app.use(mongoSanitize);
app.use(hpp());
app.use(compression());

app.use(
  "/uploads",
  (_req, res, next) => {
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    next();
  },
  express.static(path.resolve(process.cwd(), "uploads"))
);

app.get("/health", (req, res) => {
  const m = getMessages(req.locale);
  res.json({
    success: true,
    message: m.common.healthOk,
    data: { status: "ok", env: env.NODE_ENV, locale: req.locale },
  });
});

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

app.use("/api/v1", apiLimiter, apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
