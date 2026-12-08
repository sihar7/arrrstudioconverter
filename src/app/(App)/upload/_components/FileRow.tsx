"use client";

import { Check, Copy, OpenNewWindow, Pause, Play, Refresh, Upload, WarningTriangle, Xmark } from "iconoir-react";
import { cn, copyText, formatBytes, formatDuration } from "@/lib/utils";
import { robloxAssetConfigureUrl } from "@/Url/Url";
import { useT } from "@/hooks/useT";
import { useToast } from "@/hooks/useToast";
import Button from "@/components/ui/Button";
import IconButton from "@/components/ui/IconButton";
import Progress from "@/components/ui/Progress";
import { inputClass } from "@/components/ui/Field";
import type { FileItem } from "../_hooks/useFileUpload";

interface Props {
  /** Nomor urut di tracklist (mulai 1) */
  index: number;
  item: FileItem;
  playing: boolean;
  canUpload: boolean;
  onPlay: () => void;
  onRename: (name: string) => void;
  onUpload: () => void;
  onRemove: () => void;
}

/**
 * Satu file: pratinjau · nama aset (bisa diubah) · aksi; di bawahnya baris status selebar nama
 * (bar progres + persen saat mengirim, ID saat selesai, pesan saat gagal). File yang belum dikirim tidak diberi label.
 */
export default function FileRow({ index, item, playing, canUpload, onPlay, onRename, onUpload, onRemove }: Props) {
  const { t, f } = useT();
  const U = t.fileUpload;
  const toast = useToast();
  const running = item.status === "sending" || item.status === "processing";
  const locked = running || item.status === "done";
  const done = item.status === "done" && item.assetId;

  return (
    <li className={cn("border-b border-line/60 transition-colors duration-300 last:border-b-0", done && "bg-ok/[0.05]")}>
      <div className="flex items-center gap-3 px-4 py-3.5 sm:gap-4 sm:px-5 desk:py-2.5">
        <span aria-hidden="true" className="hidden w-6 shrink-0 font-mono text-[13px] tabular-nums text-fg-3 sm:block">
          {String(index).padStart(2, "0")}
        </span>
        {/* Pratinjau: ubin format + tombol putar */}
        <button
          type="button"
          onClick={onPlay}
          aria-label={`${playing ? U.pause : U.play} — ${item.file.name}`}
          aria-pressed={playing}
          className={cn(
            "relative grid size-12 shrink-0 cursor-pointer place-items-center rounded-full ring-[1.5px] transition-[background-color,color] duration-200 active:translate-y-px desk:size-10",
            playing ? "bg-brand text-on-brand ring-fg" : "bg-fg/[0.06] text-fg-2 ring-transparent hover:bg-fg/[0.1] hover:text-fg",
          )}
        >
          {playing ? <Pause width={18} height={18} /> : <Play width={18} height={18} />}
          <span className="absolute -bottom-1.5 rounded-[4px] bg-surface px-1 font-mono text-[9.5px] font-semibold uppercase tracking-wide text-fg-3 shadow-[0_0_0_1px_var(--hairline)]">
            {item.ext}
          </span>
        </button>

        <div className="min-w-0 flex-1">
          <input
            aria-label={`${t.upload.name} — ${item.file.name}`}
            maxLength={50}
            value={item.name}
            disabled={locked}
            onChange={(e) => onRename(e.target.value)}
            className={cn(
              inputClass,
              "h-10 px-3 text-[15px] font-semibold desk:h-8 desk:text-[13px]",
              locked && "bg-transparent px-0 hover:bg-transparent disabled:opacity-100",
            )}
          />
          <p className="mt-1 truncate text-[12px] text-fg-3" title={item.file.name}>
            {item.file.name} · {formatBytes(item.file.size)}
            {item.duration != null && ` · ${formatDuration(item.duration)}`}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {done ? (
            <a
              href={robloxAssetConfigureUrl(item.assetId!)}
              target="_blank"
              rel="noreferrer"
              aria-label={U.openRoblox}
              title={U.openRoblox}
              className="state-layer inline-flex size-11 items-center justify-center rounded-full text-fg-2 hover:text-fg desk:size-8 desk:rounded-[8px]"
            >
              <OpenNewWindow width={17} height={17} />
            </a>
          ) : (
            <Button
              size="sm"
              variant={item.status === "error" ? "outline" : "ghost"}
              loading={running}
              disabled={!canUpload || !item.name.trim()}
              icon={item.status === "error" ? <Refresh /> : <Upload />}
              onClick={onUpload}
              className="max-sm:w-11 max-sm:px-0 max-sm:[&>span]:sr-only"
              aria-label={item.status === "error" ? U.retry : U.uploadOne}
            >
              <span>{item.status === "error" ? U.retry : U.uploadOne}</span>
            </Button>
          )}
          <IconButton label={U.remove} icon={<Xmark width={18} height={18} />} disabled={running} onClick={onRemove} />
        </div>
      </div>

      {/* Baris status — sejajar nama (lewat ubin pratinjau) */}
      {item.status !== "idle" && (
        <div className="-mt-1 pb-3.5 pl-[76px] pr-4 sm:pl-[124px] sm:pr-5 desk:pb-2.5 desk:sm:pl-[116px]" aria-live="polite">
          {running && (
            <div className="flex items-center gap-3">
              <Progress
                value={item.status === "sending" ? item.progress : null}
                label={item.status === "sending" ? f(U.sending, { pct: item.progress }) : U.processing}
                className="h-1.5 flex-1 rounded-full"
              />
              <span className="shrink-0 text-[12.5px] font-medium tabular-nums text-fg-2">
                {item.status === "sending" ? f(U.sending, { pct: item.progress }) : U.processing}
              </span>
            </div>
          )}
          {done && (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-ok">
                <Check width={15} height={15} strokeWidth={2.4} aria-hidden="true" /> {U.done}
              </span>
              <button
                type="button"
                onClick={async () => (await copyText(item.assetId!)) && toast(t.toast.copied, "ok")}
                title={U.copyId}
                className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-2 font-mono text-[13px] text-fg transition-colors hover:bg-fg/[0.06] desk:min-h-7"
              >
                {item.assetId}
                <Copy width={14} height={14} aria-hidden="true" />
                <span className="sr-only">{U.copyId}</span>
              </button>
            </p>
          )}
          {item.status === "error" && (
            <p role="alert" className="flex items-start gap-1.5 text-[13px] leading-snug text-err">
              <WarningTriangle width={14} height={14} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                <span className="font-semibold">{U.failed}</span>
                {item.error ? ` — ${item.error}` : ""}
              </span>
            </p>
          )}
        </div>
      )}
    </li>
  );
}
