import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { errorHandler } from "./middleware/error-handler.js";
import { authRoutes } from "./routes/auth-routes.js";
import { budgetRoutes } from "./routes/budget-routes.js";
import { categoryRoutes } from "./routes/category-routes.js";
import { dashboardRoutes } from "./routes/dashboard-routes.js";
import { savingsRoutes } from "./routes/savings-routes.js";
import { transactionRoutes } from "./routes/transaction-routes.js";
import { HttpError } from "./utils/errors.js";

// Aplikasi Express dibuat terpisah dari server.ts agar bisa diuji tanpa membuka port.
export const app = express();

// Keamanan dasar: sembunyikan header X-Powered-By dan pasang header pengaman dari Helmet.
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(helmet());
// Izinkan hanya origin frontend, dengan credentials agar cookie sesi ikut terkirim.
app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true }));
// Baca body JSON (maksimal 32 KB) dan cookie.
app.use(express.json({ limit: "32kb" }));
app.use(cookieParser());

// Endpoint cek kesehatan untuk Docker atau pemantauan.
app.get("/health", (_request, response) => response.json({ data: { status: "ok" } }));
// Daftar route API; semua route selain auth dilindungi middleware authRequired di file route masing-masing.
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/categories", categoryRoutes);
app.use("/api/v1/budgets", budgetRoutes);
app.use("/api/v1/transactions", transactionRoutes);
app.use("/api/v1/dashboard", dashboardRoutes);
app.use("/api/v1/savings-goals", savingsRoutes);

// Endpoint yang tidak dikenal dijawab 404, lalu semua error ditangani oleh satu handler terpusat.
app.use((_request, _response, next) => next(new HttpError(404, "NOT_FOUND", "Endpoint tidak ditemukan.")));
app.use(errorHandler as ErrorRequestHandler);
