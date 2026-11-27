// Konteks audio dan buffer suara dibuat sekali lalu dipakai ulang agar suara tidak dimuat berulang.
let audioContext: AudioContext | null = null;
let soundBufferPromise: Promise<AudioBuffer | null> | null = null;
// Kunci localStorage untuk preferensi suara notifikasi.
const soundPreferenceKey = "sisa-in-notification-sound";

// Cek apakah suara notifikasi aktif (default aktif; di server atau saat storage diblokir dianggap aktif).
export function isNotificationSoundEnabled() {
  if (typeof window === "undefined") return true;
  try { return window.localStorage.getItem(soundPreferenceKey) !== "off"; }
  catch { return true; }
}

// Simpan pilihan suara notifikasi di browser.
export function saveNotificationSoundPreference(enabled: boolean) {
  if (typeof window === "undefined") return;
  try { window.localStorage.setItem(soundPreferenceKey, enabled ? "on" : "off"); }
  catch { /* Suara tetap berfungsi pada sesi ini walau penyimpanan browser tidak tersedia. */ }
}

// Browser hanya mengizinkan audio setelah ada interaksi pengguna, jadi fungsi ini dipanggil saat klik/submit:
// membuat AudioContext, melanjutkannya bila tertahan, dan mulai memuat file suara.
export function unlockTransactionSound() {
  if (typeof window === "undefined" || !window.AudioContext) return null;

  audioContext ??= new window.AudioContext();
  if (audioContext.state === "suspended") void audioContext.resume();
  soundBufferPromise ??= fetch("/sounds/transaction-alert.wav")
    .then(async (response) => {
      if (!response.ok) return null;
      return audioContext!.decodeAudioData(await response.arrayBuffer());
    })
    .catch(() => null);

  return audioContext;
}

// Putar suara notifikasi bila aktif; kegagalan audio tidak boleh mengganggu proses menyimpan data.
export async function playTransactionSound(context: AudioContext | null) {
  if (!context || !isNotificationSoundEnabled()) return;

  try {
    await context.resume();
    const buffer = await soundBufferPromise;
    if (!buffer) return;

    const source = context.createBufferSource();
    const volume = context.createGain();
    source.buffer = buffer;
    volume.gain.value = 0.55;
    source.connect(volume);
    volume.connect(context.destination);
    source.start();
  } catch {
    // Transaksi tetap tersimpan walau browser gagal memutar suara.
  }
}
