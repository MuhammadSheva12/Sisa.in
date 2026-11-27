import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

// Skrip pengembangan: kompilasi backend, lalu jalankan API, pengompilasi (watch), dan Next.js bersamaan.
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const isWindows = process.platform === "win32";
const node = process.execPath;
const backend = resolve(root, "backend");
const compiler = resolve(backend, "node_modules/typescript/bin/tsc");
// Kompilasi backend sekali di awal; berhenti bila ada error TypeScript.
const initialBuild = spawnSync(node, [compiler, "-p", "tsconfig.json"], { cwd: backend, stdio: "inherit", env: process.env, windowsHide: true });
if (initialBuild.status !== 0) process.exit(initialBuild.status ?? 1);

// Daftar proses anak dan penanda sedang berhenti.
let stopping = false;
const children = [];
// Jalankan satu layanan sebagai proses anak; bila gagal atau berhenti tak wajar, hentikan semuanya.
function startService({ name, cwd, args }) {
  console.log(`[${name}] starting`);
  const child = spawn(node, args, { cwd, stdio: "inherit", env: process.env, windowsHide: true });
  child.on("error", (error) => {
    console.error(`[${name}] failed to start: ${error.message}`);
    shutdown(1);
  });
  child.on("exit", (code) => {
    if (!stopping && code !== 0) shutdown(code ?? 1);
  });
  children.push(child);
}

// API (restart otomatis saat hasil kompilasi berubah), kompilasi ulang otomatis, dan frontend Next.js.
startService({ name: "api", cwd: backend, args: ["--watch", "dist/server.js"] });
startService({ name: "api-build", cwd: backend, args: [compiler, "-p", "tsconfig.json", "--watch", "--preserveWatchOutput"] });
startService({ name: "web", cwd: root, args: [resolve(root, "node_modules/next/dist/bin/next"), "dev", "-p", "3000"] });

// Hentikan semua proses anak (Windows memakai taskkill agar seluruh pohon proses ikut berhenti).
function shutdown(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode !== null || child.pid === undefined) continue;
    if (isWindows) spawn("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore", windowsHide: true });
    else child.kill("SIGTERM");
  }
  process.exitCode = code;
}

// Tangani Ctrl+C dan sinyal berhenti.
process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
