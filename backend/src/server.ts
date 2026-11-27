import { app } from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./db/prisma.js";

// Jalankan server HTTP pada port dari konfigurasi.
const server = app.listen(env.PORT, () => {
  console.info(`Sisa.in API listening on port ${env.PORT}`);
});

// Matikan server dengan rapi: berhenti menerima koneksi, putuskan database, lalu keluar.
async function shutdown() {
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

// Tangani Ctrl+C (SIGINT) dan perintah berhenti dari Docker (SIGTERM).
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
