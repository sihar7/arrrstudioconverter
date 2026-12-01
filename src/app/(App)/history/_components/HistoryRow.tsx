"use client";

import { useState, type MouseEvent } from "react";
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

/**
 * Satu riwayat. Mode biasa: klik kartu = buka/tutup detail, aksi cepat di kanan.
 * Mode pilih: klik kartu = pilih (sorot + centang di thumbnail), aksi disembunyikan.
 */
export default function HistoryRow({ item, coverUrl, coverBusy, selecting, selected, onToggle, onLongPress, onUpload, onPermission, onUploadCover, onDelete }: Props) {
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
  const uploadLabel = reupload ? h.reupload : "Roblox";
  const permLabel = (p: { mode: string; placeId: string | null }) =>
    p.mode === "public" ? t.upload.permPublic : p.mode === "group" ? `${t.permission.group} ${p.placeId}` : `${t.upload.permPlace} ${p.placeId}`;
  const failed = rb?.permissions.filter((p) => p.status === "failed") ?? [];
  const coverId = coverAssetId(item.cover);

  const copy = async (text: string) => {
    if (await copyText(text)) toast(t.toast.copied, "ok");
  };

  const onCardClick = (e: MouseEvent) => {
    if (lp.consume()) return;
    if (selecting) onToggle(e.shiftKey);
    else setOpen((v) => !v);
  };

  return (
    <li
      className={cn(
        "group relative border-b border-line/60 transition-colors duration-200 last:border-b-0",
        selected ? "bg-accent/[0.07]" : "hover:bg-raised/50",
      )}
    >
      {/* Penanda terpilih di tepi kiri */}
      <span aria-hidden="true" className={cn("absolute inset-y-0 left-0 w-0.5 origin-center bg-accent transition-transform duration-300 ease-[var(--ease)]", selected ? "scale-y-100" : "scale-y-0")} />

      <div className="flex items-center gap-3 px-4 py-3.5 sm:gap-4 sm:px-5">
        <button
          type="button"
          onClick={onCardClick}
          {...lp.handlers}
          aria-pressed={selecting ? selected : undefined}
          aria-expanded={selecting ? undefined : open}
          className="flex min-w-0 flex-1 cursor-pointer select-none items-center gap-3 text-left sm:gap-4"
        >
          {/* Cover kotak (album, atau thumbnail video dipotong tengah) */}
          <span className={cn("relative size-14 shrink-0 overflow-hidden rounded-s bg-raised transition-transform duration-200 sm:size-16", selected && "scale-[0.94]")}>
            {coverUrl || item.thumbnail ? (
              <Image src={coverUrl ?? item.thumbnail} alt="" fill sizes="64px" unoptimized loading="lazy" className={cn("object-cover", !coverUrl && "scale-[1.35]")} />
            ) : (
              // File dari perangkat: tanpa thumbnail → ubin nada
              <span className="absolute inset-0 grid place-items-center text-fg-3">
                <MusicDoubleNote width={22} height={22} aria-hidden="true" />
              </span>
            )}
            <span
              aria-hidden="true"
              className={cn(
                "absolute inset-0 flex items-center justify-center bg-accent/55 text-on-accent transition-opacity duration-200",
                selected ? "opacity-100" : "opacity-0",
              )}
            >
              <span className={cn("flex size-7 items-center justify-center rounded-full bg-accent shadow-[var(--elev-2)]", selected && "pick-pop")}>
                <Check width={18} height={18} strokeWidth={2.4} />
              </span>
            </span>
          </span>

          <span className="min-w-0 flex-1">
            <span className="line-clamp-1 text-[14.5px] font-semibold leading-snug [overflow-wrap:anywhere] sm:line-clamp-2" title={item.title}>
              {item.title}
            </span>
            <span className="mt-1 flex min-w-0 items-center gap-1.5 font-mono text-[11.5px] text-fg-3">
              <PlatformChip videoId={item.videoId} className="font-sans" />
              <span className="truncate">
              {relTime(item.createdAt, t)} · {formatDuration(item.duration)} · {item.format.toUpperCase()} · {formatBytes(item.size)}
              {/* Terbuka → efek tampil lengkap di bagian Efek */}
              {chips.length > 0 && !open && ` · ${chips.slice(0, 2).join(" · ")}`}
            </span>
            </span>
            <span className="mt-2 flex flex-wrap items-center gap-1.5">
              {rb ? (
                <Badge tone={stateTone(rb.state)}>{h.states[rb.state]}</Badge>
              ) : (
                <Badge tone="neutral" dot={false}>
                  {h.notUploaded}
                </Badge>
              )}
              {failed.length > 0 && <Badge tone="err">{t.permission.failed}</Badge>}
              <span className="text-[11.5px] text-fg-3">{item.fileAvailable ? f(h.fileUntil, { time: formatClock(item.fileExpiresAt, lang) }) : h.fileExpired}</span>
            </span>
          </span>
        </button>

        {/* Aksi cepat — disembunyikan di mode pilih; di desktop muncul saat hover/fokus */}
        {!selecting && (
          <div className="flex shrink-0 items-center gap-0.5 transition-opacity duration-200 [@media(hover:hover)]:opacity-60 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:focus-within:opacity-100">
            {item.fileAvailable && (
              <a
                href={withBase(`/api/files/${item.fileId}?dl=1`)}
                download
                aria-label={t.common.download}
                title={t.common.download}
                className="hidden size-10 items-center justify-center rounded-s text-fg-2 transition-colors hover:bg-hover hover:text-fg sm:inline-flex"
              >
                <Download width={18} height={18} />
              </a>
            )}
            {canUpload && (
              <Button size="sm" variant="ghost" icon={<Upload width={14} height={14} />} onClick={onUpload} className="hidden md:inline-flex">
                {uploadLabel}
              </Button>
            )}
            {rb?.assetId && (
              <Button size="sm" variant="ghost" icon={<Lock width={14} height={14} />} onClick={onPermission} className="hidden md:inline-flex">
                {h.setPermission}
              </Button>
            )}
            <IconButton label={t.common.delete} icon={<Trash width={16} height={16} />} onClick={onDelete} className="hover:text-err" />
            <IconButton
              label={h.details}
              icon={<NavArrowDown width={18} height={18} className={cn("transition-transform duration-300", open && "rotate-180")} />}
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
            />
          </div>
        )}
      </div>

      {/* Detail (buka/tutup) */}
      {open && !selecting && (
        <div className="fade-swap grid gap-4 border-t border-line/50 bg-bg/30 px-4 py-4 sm:grid-cols-2 sm:px-5 lg:grid-cols-[1fr_1fr_auto]">
          <div className="min-w-0">
            <p className="caps text-[10px] text-fg-3">{h.effects}</p>
            <p className="mt-1.5 font-mono text-[12px] leading-relaxed text-fg-2">{chips.length ? chips.join(" · ") : h.noEffects}</p>
            <p className="caps mt-4 text-[10px] text-fg-3">{h.playback}</p>
            <RobloxPlaybackChip options={item.options} className="mt-1.5" />
          </div>

          <div className="min-w-0">
            <p className="caps text-[10px] text-fg-3">Roblox</p>
            {rb?.assetId ? (
              <div className="mt-1.5 flex flex-col items-start gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copy(rb.assetId!)}
                    title={h.copyId}
                    className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-xs bg-raised px-2 font-mono text-[12.5px] text-fg transition-colors hover:bg-hover"
                  >
                    {rb.assetId} <Copy width={13} height={13} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => copy(`rbxassetid://${rb.assetId}`)}
                    className="min-h-8 cursor-pointer text-[12px] text-fg-3 underline decoration-line-2 underline-offset-4 hover:text-fg"
                  >
                    {h.copyRbx}
                  </button>
                </div>
                {/* Cover (Decal) — ID gambar siap dipakai ImageLabel */}
                {coverId ? (
                  <button
                    type="button"
                    onClick={() => copy(coverId)}
                    title={h.copyCover}
                    className="inline-flex min-h-8 min-w-0 cursor-pointer items-center gap-2 rounded-xs bg-raised py-1 pl-1 pr-2 font-mono text-[12.5px] text-fg transition-colors hover:bg-hover"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {(coverUrl || item.thumbnail) && <img src={coverUrl ?? item.thumbnail} alt="" className="size-6 shrink-0 rounded-[5px] object-cover" />}
                    <span className="font-sans text-fg-3">{t.upload.coverLabel}</span>
                    <span className="truncate">{coverId}</span>
                    <Copy width={13} height={13} aria-hidden="true" className="shrink-0" />
                  </button>
                ) : (
                  (coverUrl || item.videoId) && <Button size="sm" variant="ghost" loading={coverBusy} icon={<MediaImage width={14} height={14} />} onClick={onUploadCover}>
                    {coverBusy ? t.upload.coverUploading : h.uploadCover}
                  </Button>
                )}
                {/* HP: tombol "Atur izin" di baris disembunyikan (sempit) → ada di detail */}
                <Button size="sm" variant="ghost" icon={<Lock width={14} height={14} />} onClick={onPermission} className="md:hidden">
                  {h.setPermission}
                </Button>
                {rb.permissions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {rb.permissions.map((p) => (
                      <span key={`${p.mode}-${p.placeId}`} title={p.message ?? undefined}>
                        <Badge tone={p.status === "granted" ? "ok" : p.status === "failed" ? "err" : "neutral"}>
                          {permLabel(p)} ·{" "}
                          {t.permission[p.status === "granted" ? "granted" : p.status === "failed" ? "failed" : "pending"]}
                        </Badge>
                      </span>
                    ))}
                  </div>
                )}
                {failed.map((p) => (
                  <p key={`${p.mode}-${p.placeId}`} className="text-[12px] leading-snug text-err">
                    {permLabel(p)}: {p.message ?? t.permission.failed}
                  </p>
                ))}
                <a
                  href={robloxAssetConfigureUrl(rb.assetId)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-8 items-center gap-1.5 text-[12.5px] text-fg-2 underline decoration-line-2 underline-offset-4 hover:text-fg"
                >
                  <OpenNewWindow width={13} height={13} aria-hidden="true" />
                  {h.openDashboard}
                </a>
              </div>
            ) : (
              <p className="mt-1.5 text-[13px] text-fg-3">{h.notUploaded}</p>
            )}
          </div>

          {/* Aksi lengkap untuk layar kecil (di desktop sudah ada di baris) */}
          <div className="flex flex-wrap items-start gap-2 sm:col-span-2 lg:col-span-1 lg:flex-col lg:items-end">
            {item.fileAvailable && (
              <a href={withBase(`/api/files/${item.fileId}?dl=1`)} download className="inline-flex min-h-10 items-center gap-2 rounded-s border border-line px-3 text-[13px] font-semibold text-fg-2 transition-colors hover:border-line-2 hover:text-fg sm:hidden">
                <Download width={15} height={15} aria-hidden="true" />
                {t.common.download}
              </a>
            )}
            {canUpload && (
              <Button size="sm" variant="tonal" icon={<Upload width={14} height={14} />} onClick={onUpload} className="md:hidden">
                {uploadLabel}
              </Button>
            )}
            {rb?.assetId && (
              <Button size="sm" variant="tonal" icon={<Lock width={14} height={14} />} onClick={onPermission} className="md:hidden">
                {h.setPermission}
              </Button>
            )}
          </div>
        </div>
      )}
    </li>
  );
}
