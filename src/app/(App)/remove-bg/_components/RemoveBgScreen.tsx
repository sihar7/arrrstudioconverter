"use client";

import { useRef, useState } from "react";
import { Download, Refresh } from "iconoir-react";
import { useMeQuery } from "@/store/api/baseApi";
import { usePlans } from "@/hooks/usePlans";
import { isTopPlan, cheapestPlan } from "@/lib/schemas/plans";
import { useT } from "@/hooks/useT";
import { useToast } from "@/hooks/useToast";
import { useAiModel } from "@/hooks/useAiModel";
import { MODELS } from "@/lib/ai/runtime";
import { baseName, canvasToBlob, fitWithin, nextFrame, saveBlob } from "@/lib/ai/image";
import { composeCutout, predictMask, type Background } from "@/lib/ai/pipelines";
import Button from "@/components/ui/Button";
import Segmented from "@/components/ui/Segmented";
import { DrawerGroup, Status } from "@/components/imagetools/Studio";
import ImageToolFrame, { ModelLine, PlanCap, useImageSource, useResultUrl, type ImageSource } from "@/components/imagetools/ImageToolFrame";

type BgMode = "transparent" | "white" | "color" | "blur";

const spec = (mode: BgMode, color: string): Background =>
  mode === "white" ? { kind: "color", color: "#ffffff" } : mode === "color" ? { kind: "color", color } : mode === "blur" ? { kind: "blur" } : { kind: "transparent" };

/** Hapus background: model jalan sekali per gambar, ganti latar hanya menggabung ulang (instan) */
export default function RemoveBgScreen() {
  const { t, f } = useT();
  const s = t.rmbg;
  const g = t.imgtools;
  const toast = useToast();
  const { data: me } = useMeQuery();
  const planId = me?.plan?.id ?? "free";
  const plan = usePlans().plans[planId];
  const fullBg = plan.imageBg === "full";
  // Admin: model presisi penuh + inferensi ganda + penyempurnaan tepi (lib/ai/pipelines predictMask)
  const pro = plan.imageAi === "pro";

  const model = useAiModel(pro ? MODELS.removeBgPro : MODELS.removeBg);
  const { source, load, clear } = useImageSource();
  const [result, setResult] = useResultUrl();
  const [busy, setBusy] = useState(false);
  const [bg, setBg] = useState<BgMode>("transparent");
  const [color, setColor] = useState("#2f6fed");
  const mask = useRef<HTMLCanvasElement | null>(null);

  const compose = async (src: ImageSource, mode: BgMode, c: string) => {
    if (!mask.current) return;
    const out = composeCutout(src.bitmap, mask.current, spec(mode, c));
    setResult(await canvasToBlob(out), out.width, out.height);
  };

  const run = async (src: ImageSource) => {
    setBusy(true);
    setResult(null);
    mask.current = null;
    try {
      const { session } = await model.ensure();
      await nextFrame();
      const size = fitWithin(src.w, src.h, plan.imageMaxSide);
      mask.current = await predictMask(session, src.bitmap, size.w, size.h, { tta: pro, refine: pro });
      await compose(src, bg, color);
      toast(s.done, "ok");
    } catch {
      toast(g.failed, "err");
    } finally {
      setBusy(false);
    }
  };

  const onFile = async (file: File) => {
    const src = await load(file);
    if (src) await run(src);
  };

  const changeBg = (mode: BgMode) => {
    setBg(mode);
    if (source) void compose(source, mode, color);
  };
  const changeColor = (c: string) => {
    setColor(c);
    if (source && bg === "color") void compose(source, "color", c);
  };

  const size = source ? fitWithin(source.w, source.h, plan.imageMaxSide) : null;
  const scaledFrom = source && size && size.w < source.w ? `${source.w}×${source.h}` : null;
  const bgPlan = t.plan.names[cheapestPlan((p) => p.imageBg === "full")];

  const modelBusy = model.status === "loading" && model.progress < 1;

  return (
    <ImageToolFrame
      compareMode="after"
      steps={s.how}
      title={s.title}
      sub={s.sub}
      source={source}
      onFile={(file) => void onFile(file)}
      onClear={() => {
        clear();
        setResult(null);
        mask.current = null;
      }}
      resultUrl={result?.url}
      busy={busy}
      lead={
        <div className="flex items-center gap-3">
          <span className="text-[14px] font-semibold text-fg-2 max-sm:hidden desk:text-[12.5px]">{s.background}</span>
          <Segmented
            label={s.background}
            value={bg}
            onChange={changeBg}
            className="min-w-0 flex-1 sm:w-[340px] desk:w-[300px]"
            options={[
              { value: "transparent", label: s.bg.transparent },
              { value: "white", label: s.bg.white },
              { value: "color", label: s.bg.color, disabled: !fullBg },
              { value: "blur", label: s.bg.blur, disabled: !fullBg },
            ]}
          />
          {bg === "color" && (
            <input
              type="color"
              aria-label={s.color}
              value={color}
              onChange={(e) => changeColor(e.target.value)}
              className="h-11 w-12 shrink-0 cursor-pointer rounded-[10px] border-[1.5px] border-fg bg-transparent p-1 desk:h-8 desk:w-10"
            />
          )}
        </div>
      }
      status={
        model.status === "error" || modelBusy ? (
          <ModelLine model={MODELS.removeBg} state={model} />
        ) : busy ? (
          <Status tone="busy">{g.working}</Status>
        ) : scaledFrom && result ? (
          <Status tone="warn">{f(g.capScaled, { from: scaledFrom, plan: t.plan.names[planId] })}</Status>
        ) : result ? (
          <Status tone="ok">{f(g.readyPng, { w: result.w, h: result.h })}</Status>
        ) : null
      }
      actions={
        <>
          {source && !busy && (
            <Button variant="subtle" icon={<Refresh width={18} height={18} />} onClick={() => void run(source)}>
              {s.rerun}
            </Button>
          )}
          <Button
            variant="primary"
            size="lg"
            icon={<Download width={18} height={18} />}
            loading={busy}
            disabled={!result}
            onClick={() => result && source && saveBlob(result.blob, `${baseName(source.file.name)}-no-bg.png`)}
          >
            {busy ? g.processing : g.download}
          </Button>
        </>
      }
      drawer={
        <div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
          <DrawerGroup title={g.quality}>
            <PlanCap plan={planId} planName={t.plan.names[planId]} max={plan.imageMaxSide} top={isTopPlan(planId)} />
            {!fullBg && (
              <p className="text-[13px] leading-relaxed text-fg-3">
                {s.bg.color} & {s.bg.blur}: {f(g.locked, { plan: bgPlan })}.
              </p>
            )}
            {pro && <p className="text-[13px] leading-relaxed text-fg-3">{g.proMode} — {s.proHint}</p>}
          </DrawerGroup>
          <DrawerGroup title={g.engine}>
            <ModelLine model={MODELS.removeBg} state={model} />
            <p className="text-[13px] leading-relaxed text-fg-3">{g.privacy}</p>
          </DrawerGroup>
        </div>
      }
    />
  );
}
