/**
 * Sinyal "server tidak bisa dihubungi" dari apiFetch ke ServerWatcher (kartu status di deck toast).
 * Pakai CustomEvent di window supaya lib/utils tidak bergantung pada store Redux.
 */
export const SERVER_DOWN_EVENT = "arr:server-down";

export function reportServerDown() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(SERVER_DOWN_EVENT));
}

/** Tombol "Cek sekarang" di kartu status → ServerWatcher langsung memeriksa tanpa menunggu putaran berikutnya */
export const SERVER_CHECK_EVENT = "arr:server-check";

export function requestServerCheck() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(SERVER_CHECK_EVENT));
}
