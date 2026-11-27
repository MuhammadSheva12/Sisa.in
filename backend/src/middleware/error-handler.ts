import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { HttpError } from "../utils/errors.js";

// Handler error terpusat: ubah error validasi, error aplikasi, dan error tak terduga menjadi JSON dengan format yang konsisten.
export const errorHandler: ErrorRequestHandler = (error, _request, response, next) => {
  // Bila respons sudah mulai dikirim, serahkan ke handler bawaan Express.
  if (response.headersSent) {
    next(error);
    return;
  }
  // Input tidak lolos validasi Zod: balas 400 beserta rincian per field.
  if (error instanceof ZodError) {
    response.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Periksa kembali data yang dikirim.",
        details: error.issues.map((issue) => ({ field: issue.path.join("."), message: issue.message })),
      },
    });
    return;
  }

  // Error yang sengaja dilempar aplikasi (401, 404, 409, dst.): pakai status, kode, dan pesannya.
  if (error instanceof HttpError) {
    response.status(error.status).json({
      error: { code: error.code, message: error.message, ...(error.details ? { details: error.details } : {}) },
    });
    return;
  }

  // Error tak terduga: catat di log server dan jangan bocorkan detailnya ke klien.
  console.error(error);
  response.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Terjadi kesalahan. Coba lagi sebentar." } });
};
