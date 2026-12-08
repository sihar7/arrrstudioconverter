"use client";

import { useRef, useState } from "react";
import { Download, Refresh, Xmark } from "iconoir-react";
import { useMeQuery } from "@/store/api/baseApi";
import { usePlans } from "@/hooks/usePlans";
import { isTopPlan, cheapestPlan } from "@/lib/schemas/plans";
import { useT } from "@/hooks/useT";
import { useToast } from "@/hooks/useToast";
import { useAiModel } from "@/hooks/useAiModel";
import { MODELS } from "@/lib/ai/runtime";
import { baseName, canvasToBlob, drawScaled, fitWithin, nextFrame, saveBlob } from "@/lib/ai/image";
import { upscaleImage } from "@/lib/ai/pipelines";
import Button from "@/components/ui/Button";
import Segmented from "@/components/ui/Segmented";
import { SfEnlarge } from "@/components/icons/SfIcons";
import { DrawerGroup, Status } from "@/components/imagetools/Studio";
import ImageToolFrame, { ModelLine, PlanCap, useImageSource, useResultUrl, type ImageSource } from "@/components/imagetools/ImageToolFrame";

type Scale = 2 | 4;

/** Upscale Real-ESRGAN per tile; hasil dibatasi sisi terpanjang plan (input diperkecil dulu bila perlu) */
export default function UpscaleScreen() {
  const { t, f } = useT();
  const s = t.upscale;
  const g = t.imgtools;
  const toast = useToast();
  const { data: me } = useMeQuery();
  const planId = me?.plan?.id ?? "free";
  const plan = usePlans().plans[planId];

  const model = useAiModel(MODELS.upscale);
  const { source, load, clear } = useImageSource();
  const [result, setResult] = useResultUrl();
  const [scale, setScale] = useState<Scale>(2);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const cancelled = useRef(false);

  // Admin: tiap tile diproses asli + cermin lalu dirata-rata (lib/ai/pipelines upscaleImage)
  const pro = plan.imageAi === "pro";
  // Input diperkecil supaya hasil (input × skala) tidak melewati batas plan
  const plan4 = plan.upscaleScales.includes(4);
  const inSize = source ? fitWithin(source.w, source.h, Math.floor(plan.imageMaxSide / scale)) : null;
  const outSize = inSize ? { w: inSize.w * scale, h: inSize.h * scale } : null;
  const scaledFrom = source && inSize && inSize.w < source.w ? `${source.w}×${source.h}` : null;

  const run = async (src: ImageSource) => {
    if (!inSize) return;
    cancelled.current = false;
    setBusy(true);
    setProgress(0);
    setResult(null);
    try {
      const { session } = await model.ensure();
      await nextFrame();
      const input = drawScaled(src.bitmap, inSize.w, inSize.h);
      const out = await upscaleImage(session, input, scale, (p) => setProgress(p), () => cancelled.current, { tta: pro });
      setResult(await canvasToBlob(out), out.width, out.height);
      toast(s.done, "ok");
    } catch (e) {
      if (!(e instanceof Error && e.message === "cancelled")) toast(g.failed, "err");
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  const plan4Name = t.plan.names[cheapestPlan((p) => p.upscaleScales.includes(4))];
  const modelBusy = model.status === "loading" && model.progress < 1;

  return (
    <ImageToolFrame
      title={s.title}
      sub={s.sub}
      source={source}
      onFile={(file) => {
        setResult(null);
        void load(file);
      }}
      onClear={() => {
        clear();
        setResult(null);
      }}
      resultUrl={result?.url}
      busy={busy}
      progress={progress}
      steps={s.how}
      lead={
        <div className="flex items-center gap-3">
          <span className="text-[14px] font-semibold text-fg-2 max-sm:hidden desk:text-[12.5px]">{s.scale}</span>
          <Segmented
            label={s.scale}
            value={scale}
            onChange={(v) => {
              setScale(v);
              setResult(null);
            }}
            className="min-w-0 flex-1 sm:w-[220px]"
            options={[
              { value: 2, label: "2×" },
              { value: 4, label: plan4 ? "4×" : `4× · ${plan4Name}`, disabled: !plan4 || busy },
            ]}
          />
        </div>
      }
      status={
        model.status === "error" || (modelBusy && busy) ? (
          <ModelLine model={MODELS.upscale} state={model} />
        ) : busy ? (
          <Status tone="busy">{progress != null ? f(s.progress, { pct: Math.round(progress * 100) }) : g.processing}</Status>
        ) : result ? (
          <Status tone="ok">{f(g.readyPng, { w: result.w, h: result.h })}</Status>
        ) : scaledFrom ? (
          <Status tone="warn">{f(g.capScaled, { from: scaledFrom, plan: t.plan.names[planId] })}</Status>
        ) : outSize ? (
          <Status>{f(s.willBe, outSize)}</Status>
        ) : null
      }
      actions={
        busy ? (
          <Button variant="outline" size="lg" icon={<Xmark width={18} height={18} />} onClick={() => (cancelled.current = true)}>
            {s.cancel}
          </Button>
        ) : result ? (
          <>
            <Button variant="subtle" icon={<Refresh width={18} height={18} />} onClick={() => source && void run(source)}>
              {s.rerun}
            </Button>
            <Button variant="primary" size="lg" icon={<Download width={18} height={18} />} onClick={() => source && saveBlob(result.blob, `${baseName(source.file.name)}-${scale}x.png`)}>
              {g.download}
            </Button>
          </>
        ) : (
          <Button variant="primary" size="lg" icon={<SfEnlarge size={20} />} disabled={!source} onClick={() => source && void run(source)}>
            {s.run}
          </Button>
        )
      }
      drawer={
        <div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
          <DrawerGroup title={g.quality}>
            <PlanCap plan={planId} planName={t.plan.names[planId]} max={plan.imageMaxSide} top={isTopPlan(planId)} />
            {!plan4 && <p className="text-[13px] leading-relaxed text-fg-3">4×: {f(g.locked, { plan: plan4Name })}.</p>}
            {pro && <p className="text-[13px] leading-relaxed text-fg-3">{g.proMode} — {f(s.proHint, { max: plan.imageMaxSide })}</p>}
            <p className="text-[13px] leading-relaxed text-fg-3">{s.tip}</p>
          </DrawerGroup>
          <DrawerGroup title={g.engine}>
            <ModelLine model={MODELS.upscale} state={model} />
            <p className="text-[13px] leading-relaxed text-fg-3">{g.privacy}</p>
          </DrawerGroup>
        </div>
      }
    />
  );
}
