import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { HttpError } from "../utils/errors.js";

// Pelindung route: baca token login dari cookie httpOnly, verifikasi, lalu simpan id pengguna di request.
export const authRequired: RequestHandler = (request, _response, next) => {
  // Tanpa cookie berarti belum masuk.
  const token = request.cookies?.sisa_token as string | undefined;
  if (!token) return next(new HttpError(401, "UNAUTHORIZED", "Silakan masuk untuk melanjutkan."));

  // Pastikan token sah dan memuat id pengguna (subject); selain itu dianggap sesi tidak valid atau kedaluwarsa.
  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    if (typeof payload === "string" || typeof payload.sub !== "string") {
      throw new Error("Invalid token payload");
    }
    request.userId = payload.sub;
    next();
  } catch {
    next(new HttpError(401, "UNAUTHORIZED", "Sesi berakhir. Silakan masuk kembali."));
  }
};
