"use client";

import { useEffect, useState } from "react";
import { CheckCircle, CloudXmark, Refresh, WifiOff, Xmark } from "iconoir-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setServerNotice } from "@/store/slices/toastSlice";
import { requestServerCheck } from "@/lib/serverStatus";
import Button from "@/components/ui/Button";
import Url from "@/Url/Url";
import { useT } from "@/hooks/useT";
import { cn } from "@/lib/utils";

// Setelah selama ini server belum pulih → bukan deploy biasa, arahkan ke Discord
const SLOW_AFTER_MS = 5 * 60_000;

const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/**
 * Kartu status server di deck toast. Menjelaskan sebabnya (server menyala ulang / internet user putus),
 * berapa lama sudah menunggu, dan berubah sendiri jadi "Server aktif lagi" — logika cek ada di ServerWatcher.
 */
export default function ServerNotice() {
  const dispatch = useAppDispatch();
  const { t, f } = useT();
  const s = t.server;
  const notice = useAppSelector((st) => st.toast.server);
  const [now, setNow] = useState(() => Date.now());
  const [checking, setChecking] = useState(false);

  const ticking = notice?.phase === "down" || notice?.phase === "offline";
  useEffect(() => {
    if (!ticking) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [ticking]);

  if (!notice) return null;
  const { phase } = notice;
  const slow = phase === "down" && now - notice.since > SLOW_AFTER_MS;
  const title = phase === "back" ? s.backTitle : phase === "offline" ? s.offlineTitle : slow ? s.slowTitle : s.downTitle;
  const sub = phase === "back" ? s.backSub : phase === "offline" ? s.offlineSub : slow ? s.slowSub : s.downSub;
  const Icon = phase === "back" ? CheckCircle : phase === "offline" ? WifiOff : CloudXmark;

  const checkNow = () => {
    setChecking(true);
    requestServerCheck();
    setTimeout(() => setChecking(false), 1200);
  };

  return (
    <div
      role={phase === "back" ? "status" : "alert"}
      className="relative w-full overflow-hidden rounded-[14px] border border-line/60 bg-raised/95 shadow-[0_12px_40px_-12px_rgb(0_0_0/0.5),inset_0_0.5px_0_rgb(255_255_255/0.06)] backdrop-blur-xl light:bg-white/95 light:shadow-[0_12px_32px_-12px_rgb(0_0_0/0.22),0_0_0_0.5px_rgb(0_0_0/0.06)]"
    >
      <div className="flex items-start gap-3 py-3 pl-3 pr-12">
        <span
          aria-hidden="true"
          className={cn("relative grid size-10 shrink-0 place-items-center rounded-[10px]", phase === "back" ? "bg-ok/14 text-ok" : "bg-err/14 text-err")}
        >
          <Icon width={19} height={19} strokeWidth={1.9} />
          {phase === "down" && <span className="absolute right-1.5 top-1.5 size-1.5 animate-pulse rounded-full bg-current motion-reduce:animate-none" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold leading-snug">{title}</p>
          <p className="mt-0.5 text-[12.5px] leading-snug text-fg-3">{sub}</p>
          {phase === "down" && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button size="sm" variant="tonal" loading={checking} icon={<Refresh />} onClick={checkNow}>
                {s.checkNow}
              </Button>
              {slow && (
                <a href={Url.arrDiscord} target="_blank" rel="noreferrer" className="text-[12.5px] font-medium text-accent underline-offset-2 hover:underline">
                  {s.discord}
                </a>
              )}
              <span className="ml-auto text-[12px] text-fg-3 tabular-nums">{f(s.waited, { t: clock(now - notice.since) })}</span>
            </div>
          )}
        </div>
      </div>
      <button
        type="button"
        aria-label={t.common.close}
        onClick={() => dispatch(setServerNotice(null))}
        className="absolute right-1 top-1 grid size-11 cursor-pointer place-items-center rounded-full text-fg-3 transition-colors hover:bg-fg/[0.07] hover:text-fg"
      >
        <Xmark width={16} height={16} />
      </button>
    </div>
  );
}
