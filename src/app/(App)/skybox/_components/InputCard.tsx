"use client";

import { WarningTriangle } from "iconoir-react";
import { cn, formatBytes } from "@/lib/utils";
import { useT } from "@/hooks/useT";
import Segmented from "@/components/ui/Segmented";
import Switch from "@/components/ui/Switch";

export interface SourceInfo {
  name: string;
  bytes: number;
  thumb: string;
  w: number;
  h: number;
  original: { w: number; h: number };
  scaled: boolean;
}

/**
 * Baris info sumber di bawah preview: nama · ukuran, meter ketajaman (umpan balik kualitas utama),
 * plus peringatan rasio/diperkecil bila ada. Ganti/hapus gambar ada di kepala kartu.
 */
export function SourceLine({ source, flat, faceSize }: { source: SourceInfo; flat: boolean; faceSize: number }) {
  const { t, f } = useT();
  const s = t.skybox;
  const ratio = source.original.w / source.original.h;
  // Detail per sisi = lebar sumber yang menutupi 90° (panorama: ¼ lebar · gambar biasa: ½ lebar)
  const detail = Math.round(source.original.w / (flat ? 2 : 4));
  const q = detail / faceSize;
  const tone = q >= 0.95 ? "ok" : q >= 0.6 ? "warn" : "err";
  const label = tone === "ok" ? s.sharpGood : tone === "warn" ? s.sharpOk : s.sharpLow;

  return (
    <div className="flex flex-col gap-3">
      <div className="grid items-center gap-x-6 gap-y-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,260px)]">
        <div className="flex min-w-0 items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={source.thumb} alt="" className="h-10 w-20 shrink-0 rounded-[6px] bg-fg/[0.06] object-cover" />
          <div className="min-w-0">
            <p className="truncate text-[14px] font-semibold" title={source.name}>
              {source.name}
            </p>
            <p className="text-[12.5px] tabular-nums text-fg-3">
              {source.original.w}×{source.original.h} · {formatBytes(source.bytes)}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-1.5" title={f(s.sharpDetail, { d: detail, t: faceSize, min: faceSize * (flat ? 2 : 4) })}>
          <div className="flex items-center justify-between text-[13px]">
            <span className="font-medium text-fg-2">{s.sharp}</span>
            <span className={cn("font-semibold", tone === "ok" ? "text-ok" : tone === "warn" ? "text-warn" : "text-err")}>{label}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-fg/[0.08]" role="meter" aria-label={s.sharp} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(1, q) * 100)}>
            <div
              className={cn("h-full rounded-full transition-[width] duration-500 ease-[var(--ease)]", tone === "ok" ? "bg-ok" : tone === "warn" ? "bg-warn" : "bg-err")}
              style={{ width: `${Math.max(6, Math.min(1, q) * 100)}%` }}
            />
          </div>
        </div>
      </div>
      {tone !== "ok" && <p className="text-[12.5px] leading-relaxed text-fg-3">{f(s.sharpDetail, { d: detail, t: faceSize, min: faceSize * (flat ? 2 : 4) })}</p>}
      {source.scaled && <p className="text-[12.5px] text-fg-3">{f(s.scaled, { from: `${source.original.w}px`, to: `${source.w}px` })}</p>}
      {!flat && Math.abs(ratio - 2) > 0.08 && (
        <p className="flex items-start gap-1.5 text-[12.5px] leading-relaxed text-warn">
          <WarningTriangle width={14} height={14} className="mt-0.5 shrink-0" /> {f(s.ratioWarn, { ratio: ratio.toFixed(2) })}
        </p>
      )}
    </div>
  );
}

/** Isi lipatan "Jenis gambar": panorama 360° vs gambar biasa (terdeteksi otomatis) + rapikan sambungan */
export function ProjectionOptions({ flat, onFlat, seam, onSeam }: { flat: boolean; onFlat: (v: boolean) => void; seam: boolean; onSeam: (v: boolean) => void }) {
  const { t } = useT();
  const s = t.skybox;
  return (
    <div className="flex flex-col gap-3">
      <Segmented
        label={s.projection}
        value={flat ? "flat" : "pano"}
        onChange={(v) => onFlat(v === "flat")}
        options={[
          { value: "pano", label: s.projPano },
          { value: "flat", label: s.projFlat },
        ]}
      />
      <p className="text-[13px] leading-relaxed text-fg-3">{flat ? s.projFlatHint : s.projPanoHint}</p>
      {!flat && <Switch label={s.seam} hint={s.seamHint} checked={seam} onChange={onSeam} />}
    </div>
  );
}
