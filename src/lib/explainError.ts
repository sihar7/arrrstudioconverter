import type { Lang } from "@/utils/i18n";

/**
 * Pesan error untuk user awam: APA yang terjadi + APA yang harus dilakukan + perkiraan berapa lama.
 * Dipakai apiFetch (semua request /api) dan pesan job convert dari server, jadi semua layar ikut jelas
 * tanpa tiap halaman menulis ulang. Bahasa diambil dari <html lang> (diset HtmlSync di Providers).
 */

const lang = (): Lang => (typeof document !== "undefined" && document.documentElement.lang === "en" ? "en" : "id");
type Msg = Record<Lang, string>;
const pick = (m: Msg) => m[lang()];

const M = {
  offline: {
    id: "Internet kamu terputus. Sambungkan Wi-Fi/data lagi, lalu coba ulang — halaman ini tidak perlu dimuat ulang.",
    en: "You're offline. Reconnect Wi-Fi/data and try again — no need to reload this page.",
  },
  serverDown: {
    id: "Server ARR sedang dinyalakan ulang (biasanya karena update) — butuh sekitar 1–3 menit. Tunggu sebentar lalu coba lagi; kami beri tahu begitu server aktif.",
    en: "The ARR server is restarting (usually after an update) — this takes about 1–3 minutes. Wait a moment and try again; we'll tell you when it's back.",
  },
  internal: {
    id: "Ada kesalahan di server kami, bukan dari kamu. Coba sekali lagi; kalau tetap gagal, kirim tangkapan layar ke Discord ARR.",
    en: "Something broke on our server — not your fault. Try once more; if it keeps failing, send a screenshot to the ARR Discord.",
  },
  ytBlocked: {
    id: "YouTube sedang menolak server kami (dianggap bot), jadi audio belum bisa diambil. Sistem otomatis pindah ke jalur cadangan — biasanya pulih dalam 5–30 menit, lalu coba lagi. Butuh sekarang? Unduh audionya sendiri dan pakai Impor file di Converter.",
    en: "YouTube is refusing our server right now (bot check), so the audio can't be fetched yet. We switch to a backup route automatically — it usually recovers within 5–30 minutes, then try again. Need it now? Download the audio yourself and use Import file in Converter.",
  },
  ytRate: {
    id: "YouTube membatasi jumlah permintaan dari server kami untuk sementara. Tunggu sekitar 5 menit lalu coba lagi.",
    en: "YouTube is temporarily limiting requests from our server. Wait about 5 minutes and try again.",
  },
  ytGeo: {
    id: "Video ini dikunci wilayah oleh pemiliknya, jadi tidak bisa diambil dari server kami. Coba unggahan lain dari lagu yang sama.",
    en: "This video is region-locked by its owner, so our server can't fetch it. Try another upload of the same song.",
  },
} satisfies Record<string, Msg>;

/**
 * Pesan "server mati / internet putus" — sudah dijelaskan kartu status (ServerNotice), jadi toast yang
 * memuat teks ini tidak perlu tampil lagi (satu fakta tampil sekali). `extra` = teks kamus t.toast.network.
 */
export function isInfraMessage(text: string, extra: string[] = []) {
  return [M.offline.id, M.offline.en, M.serverDown.id, M.serverDown.en, ...extra].some((m) => m && text.includes(m));
}

/** Error jaringan sebelum ada respons: offline vs server tidak menjawab */
export const networkMessage = () => pick(typeof navigator !== "undefined" && navigator.onLine === false ? M.offline : M.serverDown);

/**
 * Respons 5xx TANPA JSON {error} = bukan jawaban backend (backend selalu membalas JSON), melainkan proxy
 * Vercel/Railway yang tidak bisa menghubunginya → server mati / sedang deploy.
 */
export const isServerDownStatus = (status: number) => status >= 500;

/** Respons tanpa JSON {error} — biasanya halaman 502/503/504 dari proxy saat server mati / sedang deploy */
export function httpMessage(status: number) {
  if (isServerDownStatus(status)) return pick(M.serverDown);
  return lang() === "en" ? `Request failed (code ${status}). Try again in a moment.` : `Permintaan gagal (kode ${status}). Coba lagi sebentar lagi.`;
}

// Pesan server yang terlalu singkat/teknis → versi yang menjelaskan sebab + langkah. Dicocokkan dari awal teks.
const SERVER_TEXT: [RegExp, Msg][] = [
  [/^YouTube sedang (membatasi|memblokir) server/i, M.ytBlocked],
  [/^YouTube menolak unduhan dari server/i, M.ytBlocked],
  [/^Terlalu banyak request ke YouTube/i, M.ytRate],
  [/^Video diblokir di negara server/i, M.ytGeo],
  [/^Terjadi kesalahan di server$/i, M.internal],
];

/** Teks error dari server (respons API atau job.error) → versi yang jelas; teks lain dikembalikan apa adanya */
export function explainServerMessage(msg: string) {
  const text = msg.trim();
  for (const [re, m] of SERVER_TEXT) if (re.test(text)) return pick(m);
  return text;
}
