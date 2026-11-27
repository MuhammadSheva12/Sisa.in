// Error aplikasi dengan status HTTP, kode untuk mesin, dan pesan untuk pengguna; ditangkap oleh error-handler.
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "HttpError";
  }
}
