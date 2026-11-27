// Tambahkan properti userId (diisi middleware authRequired) ke tipe Request Express.
declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

export {};
