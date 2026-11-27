import test from "node:test";
import assert from "node:assert/strict";
import { getBudgetStatus } from "../dist/utils/budget-math.js";
import { getRemainingPerDay } from "../../lib/budget-math.mjs";

// Tes dasar backend: logika anggaran, hasil validasi input, dan perlindungan route.
test("budget status respects the 80% and 100% thresholds", () => {
  assert.equal(getBudgetStatus(79), "SAFE");
  assert.equal(getBudgetStatus(80), "NEAR");
  assert.equal(getBudgetStatus(99), "NEAR");
  assert.equal(getBudgetStatus(100), "OVER");
});

// Sisa per hari tidak boleh negatif dan dibulatkan ke bawah; hari 0 menghasilkan 0.
test("remaining daily amount never goes below zero and rounds down", () => {
  assert.equal(getRemainingPerDay(10_000, 3), 3_333);
  assert.equal(getRemainingPerDay(-100, 4), 0);
  assert.equal(getRemainingPerDay(100, 0), 0);
});

// Tes tingkat HTTP: nyalakan app di port acak (tanpa database), lalu pastikan input salah ditolak (400) dan route terlindungi menolak tanpa login (401).
test("auth validation and transaction route reject invalid or unauthenticated requests", async (t) => {
  process.env.NODE_ENV = "test";
  process.env.DATABASE_URL ??= "postgresql://postgres:postgres@localhost:5433/sisa_in?schema=public";
  process.env.JWT_SECRET ??= "test-secret-for-sisa-in-that-has-32-chars";
  process.env.CLIENT_ORIGIN ??= "http://localhost:3000";
  const { app } = await import("../dist/app.js");
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const base = `http://127.0.0.1:${address.port}/api/v1`;

  const invalidAuth = await fetch(`${base}/auth/register`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "invalid" }) });
  assert.equal(invalidAuth.status, 400);
  assert.equal((await invalidAuth.json()).error.code, "VALIDATION_ERROR");

  const transaction = await fetch(`${base}/transactions`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ categoryId: "00000000-0000-4000-8000-000000000000", type: "EXPENSE", amount: 1000, date: "2026-11-26" }) });
  assert.equal(transaction.status, 401);
  assert.equal((await transaction.json()).error.code, "UNAUTHORIZED");
});
