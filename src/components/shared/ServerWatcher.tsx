"use client";

import { useEffect } from "react";
import { useAppDispatch, useAppStore } from "@/store/hooks";
import { setServerNotice } from "@/store/slices/toastSlice";
import { SERVER_CHECK_EVENT, SERVER_DOWN_EVENT } from "@/lib/serverStatus";
import { withBase } from "@/Url/Url";

// Cek tiap 5 dtk di menit pertama (deploy Railway biasanya 1–3 mnt), lalu 15 dtk supaya tidak membebani
const FAST_MS = 5_000;
const SLOW_MS = 15_000;
const FAST_FOR_MS = 60_000;
const BACK_SHOW_MS = 6_000;

/** Backend menjawab dengan JSON? (query unik → tidak kena cache CDN) */
async function serverUp(signal: AbortSignal) {
  try {
    const r = await fetch(withBase(`/api/plans?_=${Date.now()}`), { cache: "no-store", signal });
    if (!r.ok) return false;
    await r.json();
    return true;
  } catch {
    return false;
  }
}

/**
 * Pantau status backend setelah apiFetch melapor server tidak menjawab (atau internet user putus):
 * kartu ServerNotice di deck toast menjelaskan apa yang terjadi, lalu berubah jadi "Server aktif lagi" saat pulih.
 * Semua timer/listener dipasang sekali dan dibersihkan saat unmount.
 */
export default function ServerWatcher() {
  const dispatch = useAppDispatch();
  const store = useAppStore();

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    let backTimer: ReturnType<typeof setTimeout> | null = null;
    let ctrl: AbortController | null = null;
    let since = 0;
    const phase = () => store.getState().toast.server?.phase ?? null;

    const stopPolling = () => {
      if (timer) clearTimeout(timer);
      timer = null;
      ctrl?.abort();
      ctrl = null;
    };

    const check = async () => {
      stopPolling();
      if (!navigator.onLine) return; // event "online" yang memicu cek berikutnya
      ctrl = new AbortController();
      const signal = ctrl.signal;
      const up = await serverUp(signal);
      if (signal.aborted) return;
      const p = phase();
      if (up) {
        if (p === "down") {
          dispatch(setServerNotice({ phase: "back", since, at: Date.now() }));
          if (backTimer) clearTimeout(backTimer);
          backTimer = setTimeout(() => phase() === "back" && dispatch(setServerNotice(null)), BACK_SHOW_MS);
        } else if (p === "offline") dispatch(setServerNotice(null));
        return;
      }
      // Kartu sudah ditutup user → berhenti memantau; kegagalan berikutnya memulai lagi lewat onDown
      if (p === null || p === "back") return;
      if (p !== "down") dispatch(setServerNotice({ phase: "down", since, at: Date.now() }));
      timer = setTimeout(check, Date.now() - since < FAST_FOR_MS ? FAST_MS : SLOW_MS);
    };

    const onDown = () => {
      const p = phase();
      if (p === "down" || p === "offline") return; // sudah dipantau
      since = Date.now();
      if (!navigator.onLine) return void dispatch(setServerNotice({ phase: "offline", since, at: since }));
      dispatch(setServerNotice({ phase: "down", since, at: since }));
      timer ??= setTimeout(check, FAST_MS);
    };
    const onOffline = () => {
      stopPolling();
      if (phase() !== "offline") {
        if (phase() !== "down") since = Date.now();
        dispatch(setServerNotice({ phase: "offline", since, at: Date.now() }));
      }
    };
    const onOnline = () => {
      if (phase() === "offline") void check();
    };
    const onCheck = () => {
      if (phase() === "down") void check();
    };

    window.addEventListener(SERVER_DOWN_EVENT, onDown);
    window.addEventListener(SERVER_CHECK_EVENT, onCheck);
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      stopPolling();
      if (backTimer) clearTimeout(backTimer);
      window.removeEventListener(SERVER_DOWN_EVENT, onDown);
      window.removeEventListener(SERVER_CHECK_EVENT, onCheck);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, [dispatch, store]);

  return null;
}
