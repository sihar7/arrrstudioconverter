"use client";

import { useState, type MouseEvent, type ReactNode } from "react";
import { withBase } from "@/Url/Url";
import Image from "next/image";
import { Check, Copy, Download, Lock, MediaImage, MusicDoubleNote, NavArrowDown, OpenNewWindow, Trash, Upload } from "iconoir-react";
import { cn, copyText, formatBytes, formatClock, formatDuration } from "@/lib/utils";
import { summarize } from "@/lib/audioSummary";
import { useT } from "@/hooks/useT";
import { useToast } from "@/hooks/useToast";
import { useLongPress } from "@/hooks/useLongPress";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { buttonClass } from "@/components/ui/buttonStyles";
import IconButton from "@/components/ui/IconButton";
import RobloxPlaybackChip from "@/components/shared/RobloxPlaybackChip";
import PlatformChip from "@/components/shared/PlatformChip";
import { canReupload, canUploadItem, relTime, stateTone } from "../_utils/helpers";
import { coverAssetId } from "@/lib/coverDecal";
import { robloxAssetConfigureUrl } from "@/Url/Url";
import type { HistoryItem } from "@/type/history";

interface Props {
  item: HistoryItem;
  /** Cover album; null = potongan kotak thumbnail video */
  coverUrl: string | null;
  coverBusy: boolean;
  selecting: boolean;
  selected: boolean;
  /** shift = Shift+klik (pilih rentang) */
  onToggle: (shift: boolean) => void;
  /** tekan lama (HP) → masuk mode pilih dengan item ini */
  onLongPress: () => void;
  onUpload: () => void;
  onPermission: () => void;
  onUploadCover: () => void;
  onDelete: () => void;
}

const TONE_TEXT = {
  ok: "text-ok",
  warn: "text-warn",
  err: "text-err",
  neutral: "text-fg-2",
  accent: "text-fg",
} as const;

/**
 * Satu hasil convert = satu baris: cover · judul · status yang terbaca (kalimat, bukan deretan badge) · SATU aksi utama
 * yang mengikuti keadaannya (Upload ke Roblox → Salin ID → Unduh) · panah "Lainnya" membuka detail + semua aksi.
 * Mode pilih: klik baris = pilih (sorot + centang di cover), aksi disembunyikan.
 */
export default function HistoryRow({
  item,
  coverUrl,
  coverBusy,
  selecting,
  selected,
  onToggle,
  onLongPress,
  onUpload,
  onPermission,
  onUploadCover,
  onDelete,
}: Props) {
  const { t, f, lang } = useT();
  const h = t.history;
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const lp = useLongPress(onLongPress, selecting);
  const rb = item.roblox;
  // File dari perangkat tidak diproses efek apa pun
  const chips = item.source === "file" ? [] : summarize(item.options, t);
  // Belum diupload, atau upload sebelumnya gagal/ditolak → upload (ulang) jadi ID baru
  const reupload = canReupload(item);
  const canUpload = canUploadItem(item);
  const permLabel = (p: { mode: string; placeId: string | null }) =>
    p.mode === "public" ? t.upload.permPublic : p.mode === "group" ? `${t.permission.group} ${p.placeId}` : `${t.upload.permPlace} ${p.placeId}`;
  const failed = rb?.permissions.filter((p) => p.status === "failed") ?? [];
  const coverId = coverAssetId(item.cover);
  // Aksi utama baris: yang paling mungkin dibutuhkan sekarang
  const primary: "upload" | "copy" | "download" | null = canUpload ? "upload" : rb?.assetId ? "copy" : item.fileAvailable ? "download" : null;

  const copy = async (text: string) => {
    if (await copyText(text)) toast(t.toast.copied, "ok");
  };

  const onCardClick = (e: MouseEvent) => {
    if (lp.consume()) return;
    if (selecting) onToggle(e.shiftKey);
    else setOpen((v) => !v);
  };

  // Status satu kalimat: keadaan di Roblox (warna + teks) — file & waktu ada di baris meta
  const tone = rb ? stateTone(rb.state) : canUpload ? "accent" : "neutral";
  const statusText = rb ? h.states[rb.state] : canUpload ? h.ready : h.notUploaded;
  const download = withBase(`/api/files/${item.fileId}?dl=1`);

  return (
    <li
      className={cn(
        "group relative border-b border-[var(--hairline)] transition-colors duration-200 last:border-b-0",
        selected ? "bg-brand/[0.14]" : open ? "bg-paper" : "hover:bg-paper/70",
      )}
    >
      {/* Penanda terpilih di tepi kiri */}
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-y-2 left-0 w-[3px] origin-center rounded-r-full bg-brand transition-transform duration-300 ease-[var(--ease)]",
          selected ? "scale-y-100" : "scale-y-0",
        )}
      />

      <div className="flex items-center gap-3 px-2 py-4 sm:gap-4 sm:px-3 desk:py-2.5">
        <button
          type="button"
          data-row-main
          onClick={onCardClick}
          {...lp.handlers}
          aria-pressed={selecting ? selected : undefined}
          aria-expanded={selecting ? undefined : open}
          className="flex min-w-0 flex-1 cursor-pointer select-none items-center gap-3 rounded-[8px] text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-fg sm:gap-4"
        >
          {/* Cover kotak (album, atau thumbnail video dipotong tengah) */}
          <span
            className={cn(
              "relative size-14 shrink-0 overflow-hidden rounded-[8px] bg-raised transition-transform duration-200 sm:size-16 desk:size-12",
              selected && "scale-[0.94]",
            )}
          >
            {coverUrl || item.thumbnail ? (
              <Image
                src={coverUrl ?? item.thumbnail}
                alt=""
                fill
                sizes="64px"
                unoptimized
                loading="lazy"
                className={cn("object-cover", !coverUrl && "scale-[1.35]")}
              />
            ) : (
              // File dari perangkat: tanpa thumbnail → ubin nada
              <span className="absolute inset-0 grid place-items-center text-fg-3">
                <MusicDoubleNote width={22} height={22} aria-hidden="true" />
              </span>
            )}
            <span
              aria-hidden="true"
              className={cn("absolute inset-0 grid place-items-center bg-brand/60 transition-opacity duration-200", selected ? "opacity-100" : "opacity-0")}
            >
              <span className={cn("grid size-7 place-items-center rounded-full bg-brand text-on-brand ring-[1.5px] ring-fg", selected && "pick-pop")}>
                <Check width={18} height={18} strokeWidth={2.4} />
              </span>
            </span>
          </span>

          <span className="min-w-0 flex-1">
            <span
              className="line-clamp-2 text-[15px] font-semibold leading-snug tracking-[-0.01em] text-fg [overflow-wrap:anywhere] desk:line-clamp-1 desk:text-[13.5px]"
              title={item.title}
            >
              {item.title}
            </span>
            {/* Status: titik warna + teks (warna bukan satu-satunya penanda) */}
            <span className="mt-1 flex min-w-0 items-center gap-1.5 text-[13px] desk:text-[12px]">
              <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full bg-current", TONE_TEXT[tone], tone === "accent" && "text-brand-deep")} />
              <span className={cn("shrink-0 font-semibold", TONE_TEXT[tone])}>{statusText}</span>
              {rb?.assetId && <span className="truncate font-mono text-[12px] text-fg-3 desk:text-[11px]">{rb.assetId}</span>}
              {failed.length > 0 && <span className="shrink-0 text-err">· {t.permission.failed}</span>}
            </span>
            <span className="mt-1 flex min-w-0 items-center gap-1.5 text-[12px] text-fg-3 desk:text-[11px]">
              <PlatformChip videoId={item.videoId} className="max-sm:hidden" />
              <span className="truncate">
                {relTime(item.createdAt, t)} · {formatDuration(item.duration)}
                <span className="max-sm:hidden">
                  {" "}
                  · {item.format.toUpperCase()} · {formatBytes(item.size)}
                </span>
                {" · "}
                {item.fileAvailable
                  ? f(h.fileUntil, {
                      time: formatClock(item.fileExpiresAt, lang),
                    })
                  : h.fileExpired}
              </span>
            </span>
          </span>
        </button>

        {/* Satu aksi utama + Lainnya — disembunyikan di mode pilih supaya ketukan selalu berarti "pilih" */}
        {!selecting && (
          <div className="flex shrink-0 items-center gap-1.5">
            {primary === "upload" && (
              <Button size="sm" variant="primary" icon={<Upload aria-hidden="true" />} onClick={onUpload} className="max-sm:size-11 max-sm:px-0">
                <span className="max-sm:sr-only">{reupload ? h.reupload : h.uploadRoblox}</span>
              </Button>
            )}
            {primary === "copy" && (
              <Button size="sm" variant="outline" icon={<Copy aria-hidden="true" />} onClick={() => copy(rb!.assetId!)} className="max-sm:size-11 max-sm:px-0">
                <span className="max-sm:sr-only">{h.copyIdShort}</span>
              </Button>
            )}
            {primary === "download" && (
              <a href={download} download className={buttonClass("outline", "sm", "max-sm:size-11 max-sm:px-0")}>
                <Download aria-hidden="true" />
                <span className="max-sm:sr-only">{t.common.download}</span>
              </a>
            )}
            <IconButton
              label={h.more}
              icon={<NavArrowDown width={18} height={18} className={cn("transition-transform duration-300", open && "rotate-180")} />}
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
            />
          </div>
        )}
      </div>

      {/* Detail + semua aksi lain (buka/tutup) */}
      {open && !selecting && (
        <div className="fade-swap border-t border-[var(--hairline)] px-2 pb-5 pt-4 sm:px-3 sm:pl-[92px] desk:pl-[76px] desk:pb-3 desk:pt-3">
          <dl className="grid gap-x-8 gap-y-4 text-[13.5px] sm:grid-cols-2 desk:text-[12.5px]">
            <Detail term={h.effects}>
              <span className="text-fg-2">{chips.length ? chips.join(" · ") : h.noEffects}</span>
            </Detail>
            <Detail term={h.playback}>
              <RobloxPlaybackChip options={item.options} />
            </Detail>
            {rb?.assetId && (
              <Detail term="Roblox">
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <button
                    type="button"
                    onClick={() => copy(rb.assetId!)}
                    title={h.copyId}
                    className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 font-mono text-[13px] text-fg hover:underline desk:text-[12px]"
                  >
                    {rb.assetId} <Copy width={13} height={13} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => copy(`rbxassetid://${rb.assetId}`)}
                    className="min-h-8 cursor-pointer text-fg-3 underline decoration-line-2 underline-offset-4 hover:text-fg"
                  >
                    {h.copyRbx}
                  </button>
                </span>
                {rb.permissions.length > 0 && (
                  <span className="mt-1.5 flex flex-wrap gap-1.5">
                    {rb.permissions.map((p) => (
                      <span key={`${p.mode}-${p.placeId}`} title={p.message ?? undefined}>
                        <Badge tone={p.status === "granted" ? "ok" : p.status === "failed" ? "err" : "neutral"}>
                          {permLabel(p)} · {t.permission[p.status === "granted" ? "granted" : p.status === "failed" ? "failed" : "pending"]}
                        </Badge>
                      </span>
                    ))}
                  </span>
                )}
                {failed.map((p) => (
                  <span key={`${p.mode}-${p.placeId}`} className="mt-1 block text-[12.5px] leading-snug text-err">
                    {permLabel(p)}: {p.message ?? t.permission.failed}
                  </span>
                ))}
              </Detail>
            )}
            {rb?.assetId && (coverId || coverUrl || item.videoId) && (
              <Detail term={t.upload.coverLabel}>
                {coverId ? (
                  <button
                    type="button"
                    onClick={() => copy(coverId)}
                    title={h.copyCover}
                    className="inline-flex min-h-8 min-w-0 cursor-pointer items-center gap-2 font-mono text-[13px] text-fg hover:underline desk:text-[12px]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {(coverUrl || item.thumbnail) && <img src={coverUrl ?? item.thumbnail} alt="" className="size-6 shrink-0 rounded-[5px] object-cover" />}
                    <span className="truncate">{coverId}</span>
                    <Copy width={13} height={13} aria-hidden="true" className="shrink-0" />
                  </button>
                ) : (
                  <Button size="sm" variant="ghost" loading={coverBusy} icon={<MediaImage aria-hidden="true" />} onClick={onUploadCover}>
                    {coverBusy ? t.upload.coverUploading : h.uploadCover}
                  </Button>
                )}
              </Detail>
            )}
          </dl>

          <div className="mt-4 flex flex-wrap items-center gap-2 desk:mt-3">
            {item.fileAvailable && primary !== "download" && (
              <a href={download} download className={buttonClass("ghost", "sm")}>
                <Download aria-hidden="true" />
                {t.common.download}
              </a>
            )}
            {rb?.assetId && (
              <Button size="sm" variant="ghost" icon={<Lock aria-hidden="true" />} onClick={onPermission}>
                {h.setPermission}
              </Button>
            )}
            {rb?.assetId && (
              <a href={robloxAssetConfigureUrl(rb.assetId)} target="_blank" rel="noreferrer" className={buttonClass("ghost", "sm")}>
                <OpenNewWindow aria-hidden="true" />
                {h.openDashboard}
              </a>
            )}
            <Button size="sm" variant="danger" icon={<Trash aria-hidden="true" />} onClick={onDelete} className="sm:ml-auto">
              {h.deleteOne}
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}

function Detail({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[12.5px] font-medium text-fg-3 desk:text-[11.5px]">{term}</dt>
      <dd className="mt-1">{children}</dd>
    </div>
  );
}
