"use client";

import type { MouseEvent } from "react";
import { Check, Copy, OpenNewWindow, Undo } from "iconoir-react";
import { cn, copyText } from "@/lib/utils";
import { useT } from "@/hooks/useT";
import { useToast } from "@/hooks/useToast";
import { useLongPress } from "@/hooks/useLongPress";
import { robloxAssetConfigureUrl } from "@/Url/Url";
import { SfWaveform } from "@/components/icons/SfIcons";
import AppIcon, { type IosTone } from "@/components/ui/AppIcon";
import Button from "@/components/ui/Button";
import { stateTone } from "../../history/_utils/helpers";
import type { GrantStatus, LibraryAsset } from "@/type/roblox";

const STATE_TEXT = {
  ok: "text-ok",
  warn: "text-warn",
  err: "text-err",
  neutral: "text-fg-2",
  accent: "text-fg",
} as const;
const TONE: Record<string, IosTone> = {
  Approved: "green",
  Reviewing: "orange",
  Rejected: "red",
};

interface Props {
  asset: LibraryAsset;
  selecting: boolean;
  selected: boolean;
  notOwner: boolean;
  grant?: GrantStatus;
  restoring: boolean;
  /** klik/ketuk baris: di mode pilih = pilih/lepas (shift = rentang); di luar mode = mulai memilih item ini */
  onPick: (shift: boolean) => void;
  onLongPress: () => void;
  onRestore: () => void;
}

/**
 * Satu audio di "Audio saya" — TANPA checkbox. Ubin status (warna sistem iOS) berbalik 3D
 * menjadi centang saat dipilih; baris tersorot + garis aksen di tepi kiri.
 */
export default function LibraryRow({ asset: a, selecting, selected, notOwner, grant: g, restoring, onPick, onLongPress, onRestore }: Props) {
  const { t } = useT();
  const L = t.library;
  const toast = useToast();
  const lp = useLongPress(onLongPress, selecting);

  const onClick = (e: MouseEvent) => {
    if (lp.consume()) return;
    onPick(e.shiftKey);
  };

  return (
    <li
      className={cn(
        "group relative border-b border-[var(--hairline)] transition-colors duration-200",
        selected ? "bg-brand/[0.14]" : "hover:bg-paper/70",
        a.archived && !selected && "opacity-60",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-brand transition-transform duration-[var(--spring-dur)] ease-[var(--spring-bounce)]",
          selected ? "scale-y-100" : "scale-y-0",
        )}
      />
      <div className="flex items-center gap-2 px-2 py-3.5 sm:px-3 desk:py-2">
        <button
          type="button"
          onClick={onClick}
          {...lp.handlers}
          aria-pressed={selecting ? selected : undefined}
          aria-label={selecting ? undefined : `${L.select}: ${a.name ?? a.assetId}`}
          className="flex min-w-0 flex-1 cursor-pointer select-none items-center gap-3.5 rounded-[8px] text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-fg"
        >
          <span className="flip-card size-11 shrink-0" data-on={selected}>
            <span className="flip-inner">
              <AppIcon tone={a.archived ? "gray" : (TONE[a.state ?? ""] ?? "gray")} size={44} className="flip-face">
                <SfWaveform filled />
              </AppIcon>
              <span className="flip-face flip-back grid place-items-center rounded-[27%] bg-brand text-on-brand ring-[1.5px] ring-inset ring-fg">
                <Check width={22} height={22} strokeWidth={2.4} />
              </span>
            </span>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-semibold tracking-[-0.01em]">{a.name ?? a.error ?? a.assetId}</span>
            {/* Status satu kalimat: titik warna + teks · asset ID · catatan (arsip / bukan milik / hasil izin) */}
            <span className="mt-1 flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] desk:text-[12px]">
              {a.state && (
                <span className={cn("inline-flex items-center gap-1.5 font-semibold", STATE_TEXT[stateTone(a.state)])}>
                  <span aria-hidden="true" className="size-2 rounded-full bg-current" />
                  {t.history.states[a.state]}
                </span>
              )}
              <span className="font-mono text-[12px] text-fg-3 desk:text-[11px]">{a.assetId}</span>
              {a.archived && <span className="text-fg-2">· {L.archived}</span>}
              {notOwner && <span className="text-warn">· {L.notOwner}</span>}
              {g && (
                <span className={g.status === "granted" ? "text-ok" : "text-err"} title={g.status === "failed" ? g.message : undefined}>
                  · {g.status === "granted" ? L.granted : L.failed}
                </span>
              )}
            </span>
            {g?.status === "failed" && <span className="mt-1 block text-[12px] leading-snug text-err">{g.message}</span>}
          </span>
        </button>

        {/* Aksi baris — disembunyikan di mode pilih supaya ketukan selalu berarti "pilih" */}
        {!selecting && (
          <div className="flex shrink-0 items-center gap-1">
            <Button
              size="sm"
              variant="outline"
              icon={<Copy aria-hidden="true" />}
              aria-label={L.copyId}
              onClick={async () => (await copyText(a.assetId)) && toast(t.toast.copied, "ok")}
              className="max-sm:size-11 max-sm:px-0"
            >
              <span className="max-sm:sr-only">{L.copyIdShort}</span>
            </Button>
            {a.archived ? (
              <Button size="sm" variant="ghost" loading={restoring} icon={<Undo />} onClick={onRestore}>
                {L.restore}
              </Button>
            ) : (
              <a
                href={robloxAssetConfigureUrl(a.assetId)}
                target="_blank"
                rel="noreferrer"
                aria-label={L.openDashboard}
                title={L.openDashboard}
                className="ios-press grid size-11 place-items-center rounded-full text-fg-2 hover:bg-fg/[0.06] hover:text-fg"
              >
                <OpenNewWindow width={16} height={16} />
              </a>
            )}
          </div>
        )}
      </div>
    </li>
  );
}
