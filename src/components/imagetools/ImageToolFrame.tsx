"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Trash, WarningTriangle } from "iconoir-react";
import { formatBytes } from "@/lib/utils";
import { useT } from "@/hooks/useT";
import { useToast } from "@/hooks/useToast";
import Button from "@/components/ui/Button";
import Progress from "@/components/ui/Progress";
import { formatMb, type ModelDef } from "@/lib/ai/runtime";
import type { useAiModel } from "@/hooks/useAiModel";
import CompareView from "./CompareView";
import { ActionBar, Drawer, ReplaceButton, Stage, ToolTop, UploadHero } from "./Studio";

export interface ImageSource {
  file: File;
  url: string;
  bitmap: ImageBitmap;
  w: number;
  h: number;
}

const isImage = (f: File) => /^image\/(png|jpeg|webp)$/.test(f.type);

/** Gambar sumber + object URL dengan pembersihan otomatis (ganti / hapus / tinggalkan halaman) */
export function useImageSource(onLoaded?: (s: ImageSource) => void) {
  const { t } = useT();
  const toast = useToast();
  const [source, setSource] = useState<ImageSource | null>(null);
  const ref = useRef<ImageSource | null>(null);

  const release = (s: ImageSource | null) => {
    if (!s) return;
    URL.revokeObjectURL(s.url);
    s.bitmap.close();
  };

  useEffect(() => () => release(ref.current), []);

  const load = useCallback(
    async (file: File): Promise<ImageSource | null> => {
      if (!isImage(file)) {
        toast(t.imgtools.notImage, "err");
        return null;
      }
      try {
        const bitmap = await createImageBitmap(file);
        const next = { file, url: URL.createObjectURL(file), bitmap, w: bitmap.width, h: bitmap.height };
        release(ref.current);
        ref.current = next;
        setSource(next);
        onLoaded?.(next);
        return next;
      } catch {
        toast(t.imgtools.openFail, "err");
        return null;
      }
    },
    [onLoaded, t, toast],
  );

  const clear = useCallback(() => {
    release(ref.current);
    ref.current = null;
    setSource(null);
  }, []);

  return { source, load, clear };
}

/** Object URL untuk hasil (blob) — dicabut otomatis saat diganti */
export function useResultUrl() {
  const [result, setResult] = useState<{ blob: Blob; url: string; w: number; h: number } | null>(null);
  const ref = useRef(result);
  useEffect(() => () => {
    if (ref.current) URL.revokeObjectURL(ref.current.url);
  }, []);
  const set = useCallback((blob: Blob | null, w = 0, h = 0) => {
    if (ref.current) URL.revokeObjectURL(ref.current.url);
    const next = blob ? { blob, url: URL.createObjectURL(blob), w, h } : null;
    ref.current = next;
    setResult(next);
  }, []);
  return [result, set] as const;
}

/** Baris status model AI: belum diunduh (ukuran) · progres unduh · siap (GPU/CPU) · gagal */
export function ModelLine({ model, state }: { model: ModelDef; state: ReturnType<typeof useAiModel> }) {
  const { t, f } = useT();
  const s = t.imgtools;
  if (state.status === "loading" && state.progress < 1) {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-[12.5px] tabular-nums text-fg-2">{f(s.modelLoading, { pct: Math.round(state.progress * 100) })}</p>
        <Progress value={state.progress * 100} label={s.modelLoading} />
      </div>
    );
  }
  if (state.status === "error") {
    return (
      <p className="flex items-start gap-1.5 text-[12.5px] leading-relaxed text-err">
        <WarningTriangle width={14} height={14} className="mt-0.5 shrink-0" /> {s.modelFail}
      </p>
    );
  }
  if (state.status === "ready" && state.backend) {
    return (
      <p className="flex items-center gap-2 text-[12.5px] text-fg-3">
        <span className="size-1.5 rounded-full bg-ok" aria-hidden="true" /> {s.modelReady} · {s.backend[state.backend]}
      </p>
    );
  }
  return <p className="text-[12.5px] leading-relaxed text-fg-3">{state.cached ? s.modelReady : f(s.modelFirst, { size: formatMb(model.bytes) })}</p>;
}

/** Catatan batas plan + ajakan upgrade (tersembunyi di plan tertinggi) */
export function PlanCap({ plan, planName, max, top }: { plan: string; planName: string; max: number; top: boolean }) {
  const { t, f } = useT();
  const s = t.imgtools;
  return (
    <div className="flex flex-col gap-1 text-[13px] leading-relaxed text-fg-3" data-plan={plan}>
      <p>{f(s.capNote, { plan: planName, max })}</p>
      {!top && (
        <Link href="/pricing" className="link-line w-fit font-semibold text-fg-2 hover:text-fg">
          {s.upgrade}
        </Link>
      )}
    </div>
  );
}

/**
 * Kerangka halaman alat gambar.
 * Kosong  → UploadHero (panel amber ala hero landing, seluruhnya menerima tarik-lepas).
 * Bekerja → kepala ringkas · pratinjau besar · laci "Atur sendiri" · bar aksi menempel (kontrol utama + status + tombol).
 */
export default function ImageToolFrame({
  title,
  sub,
  source,
  onFile,
  onClear,
  resultUrl,
  busy,
  progress,
  lead,
  status,
  actions,
  drawer,
  drawerMeta,
  compareMode,
  steps,
}: {
  /** tiga langkah "cara kerja" di bawah hero unggah */
  steps?: readonly string[];
  title: string;
  sub: string;
  source: ImageSource | null;
  onFile: (f: File) => void;
  onClear: () => void;
  resultUrl?: string | null;
  busy: boolean;
  progress?: number | null;
  /** kontrol utama di kiri bar aksi (mis. pilihan latar / skala) */
  lead?: ReactNode;
  /** satu kalimat status (alasan nonaktif / proses / hasil) */
  status?: ReactNode;
  /** tombol di kanan bar aksi */
  actions: ReactNode;
  /** isi laci "Atur sendiri" */
  drawer?: ReactNode;
  drawerMeta?: ReactNode;
  /** Tampilan awal hasil: "after" = hasil utuh (hapus background), "compare" = slider (upscale) */
  compareMode?: "after" | "compare";
}) {
  const { t } = useT();
  const s = t.imgtools;

  if (!source) {
    return (
      <UploadHero
        eyebrow={s.eyebrow}
        title={title}
        sub={sub}
        cta={s.choose}
        hint={s.formats}
        onFiles={(files) => onFile(files[0])}
        busy={busy}
        ill="smart"
        steps={steps}
      />
    );
  }

  return (
    <div className="flex flex-col">
      <ToolTop
        title={title}
        meta={
          <span className="block truncate" title={source.file.name}>
            {source.file.name} · {source.w}×{source.h} · {formatBytes(source.file.size)}
          </span>
        }
        actions={
          <>
            <ReplaceButton label={s.replace} onFiles={(files) => onFile(files[0])} disabled={busy} />
            <Button variant="subtle" icon={<Trash width={18} height={18} />} disabled={busy} onClick={onClear}>
              {s.remove}
            </Button>
          </>
        }
      />
      <Stage>
        <CompareView before={source.url} after={resultUrl} ratio={source.w / source.h} busy={busy} defaultMode={compareMode} />
        {progress != null && (
          <div className="mx-auto mt-4 max-w-md">
            <Progress value={progress * 100} label={s.processing} />
          </div>
        )}
      </Stage>
      <ActionBar lead={lead} status={status}>
        {actions}
      </ActionBar>
      {drawer && (
        <Drawer title={s.drawer} meta={drawerMeta}>
          {drawer}
        </Drawer>
      )}
    </div>
  );
}
