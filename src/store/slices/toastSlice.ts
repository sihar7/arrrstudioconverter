import { createSlice, nanoid, type PayloadAction } from "@reduxjs/toolkit";
import { isInfraMessage } from "@/lib/explainError";
import id from "@/utils/languages/id";
import en from "@/utils/languages/en";

const NETWORK_TEXT = [id.toast.network, en.toast.network];

export type ToastKind = "info" | "ok" | "err";
export interface Toast {
  id: string;
  kind: ToastKind;
  message: string;
  /** epoch ms — urutan deck bersama popup antrean */
  at: number;
}

/** Popup "masuk antrean" (kanan bawah, klik → Converter). Tambahan beruntun digabung ke satu popup. */
export interface QueueNotice {
  /** key item antrean, terbaru di akhir */
  keys: string[];
  /** item terakhir ternyata sudah ada di antrean */
  dup: boolean;
  /** berubah tiap tambahan → timer tutup otomatis diulang */
  stamp: number;
}

/**
 * Kartu pembaruan (tidak tutup otomatis): web = deploy baru → muat ulang;
 * desktop = update app (electron-updater) sedang diunduh / siap dipasang / harus diunduh manual (macOS).
 */
export type UpdateNotice =
  | { kind: "web"; at: number }
  | { kind: "desktop"; phase: "downloading" | "ready" | "manual"; version: string; percent: number; bps: number; at: number };

/** Kartu "Apa yang baru" (tidak tutup otomatis) — id entri changelog teratas yang belum dilihat di perangkat ini */
export interface NewsNotice {
  id: string;
  at: number;
}

/** Kartu status server (tidak tutup otomatis selama mati): down = backend tidak menjawab, offline = internet user putus, back = pulih */
export interface ServerNotice {
  phase: "down" | "offline" | "back";
  /** epoch ms mulai bermasalah (untuk "Menunggu 0:42") */
  since: number;
  at: number;
}

const toastSlice = createSlice({
  name: "toast",
  initialState: { items: [] as Toast[], queue: null as QueueNotice | null, update: null as UpdateNotice | null, news: null as NewsNotice | null, newsDialog: false, server: null as ServerNotice | null },
  reducers: {
    pushToast: {
      reducer(state, action: PayloadAction<Toast>) {
        // Server sedang mati / offline → kartu status sudah menjelaskannya, jangan diulang sebagai toast
        const p = state.server?.phase;
        if ((p === "down" || p === "offline") && action.payload.kind === "err" && isInfraMessage(action.payload.message, NETWORK_TEXT)) return;
        state.items = [...state.items.slice(-3), action.payload];
      },
      prepare(message: string, kind: ToastKind = "info") {
        return { payload: { id: nanoid(), kind, message, at: Date.now() } };
      },
    },
    dismissToast(state, action: PayloadAction<string>) {
      state.items = state.items.filter((t) => t.id !== action.payload);
    },
    queueNotice(state, action: PayloadAction<{ key: string; dup: boolean }>) {
      const { key, dup } = action.payload;
      const keys = (state.queue?.keys ?? []).filter((k) => k !== key);
      state.queue = { keys: [...keys, key].slice(-20), dup, stamp: Date.now() };
    },
    dismissQueueNotice(state) {
      state.queue = null;
    },
    // Update app desktop lebih penting dari deploy web (restart app juga memuat web terbaru) → tidak ditimpa "web"
    setUpdateNotice(state, action: PayloadAction<UpdateNotice>) {
      if (action.payload.kind === "web" && state.update?.kind === "desktop") return;
      // Progres unduhan tidak mengubah urutan kartu di deck
      const at = state.update && state.update.kind === action.payload.kind ? state.update.at : action.payload.at;
      state.update = { ...action.payload, at };
    },
    dismissUpdateNotice(state) {
      state.update = null;
    },
    setNewsNotice(state, action: PayloadAction<NewsNotice>) {
      state.news = action.payload;
    },
    dismissNewsNotice(state) {
      state.news = null;
    },
    setNewsDialog(state, action: PayloadAction<boolean>) {
      state.newsDialog = action.payload;
    },
    setServerNotice(state, action: PayloadAction<ServerNotice | null>) {
      state.server = action.payload;
    },
    dismissDesktopDownload(state) {
      if (state.update?.kind === "desktop" && state.update.phase === "downloading") state.update = null;
    },
  },
});

export const { pushToast, dismissToast, queueNotice, dismissQueueNotice, setUpdateNotice, dismissUpdateNotice, dismissDesktopDownload, setNewsNotice, dismissNewsNotice, setNewsDialog, setServerNotice } =
  toastSlice.actions;
export default toastSlice.reducer;
