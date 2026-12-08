"use client";

import { useT } from "@/hooks/useT";
import Slider from "@/components/ui/Slider";
import Segmented from "@/components/ui/Segmented";
import { DEFAULT_ADJUST, type SkyAdjust } from "../_lib/skyGl";

// 4096 hanya untuk plan dengan skyboxMaxFace ≥ 4096 (admin)
const FACE_SIZES = [512, 1024, 2048, 4096] as const;
const deg = (v: number) => `${v > 0 ? "+" : ""}${v}°`;
const pct = (v: number) => `${Math.round(v * 100)}%`;
const signed = (v: number) => `${v > 0 ? "+" : ""}${Math.round(v * 100)}`;

type Props = { adjust: SkyAdjust; onAdjust: (a: SkyAdjust) => void; disabled?: boolean };

function makeSlider({ adjust, onAdjust, disabled }: Props) {
  const set = <K extends keyof SkyAdjust>(k: K) => (v: number) => onAdjust({ ...adjust, [k]: v });
  const render = (k: keyof SkyAdjust, label: string, min: number, max: number, step: number, format: (v: number) => string) => (
    <Slider label={label} value={adjust[k]} min={min} max={max} step={step} defaultValue={DEFAULT_ADJUST[k]} onChange={set(k)} format={format} disabled={disabled} />
  );
  return render;
}

/** Arah & horizon — menempel di bawah preview karena paling sering dipakai */
export function DirectionControls(p: Props) {
  const { t } = useT();
  const s = t.skybox;
  const slider = makeSlider(p);
  return (
    <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
      {slider("yaw", s.yaw, -180, 180, 1, deg)}
      {slider("horizon", s.horizon, -30, 30, 0.5, deg)}
    </div>
  );
}

/** Warna — di laci "Atur sendiri" */
export function ColorControls(p: Props) {
  const { t } = useT();
  const s = t.skybox;
  const slider = makeSlider(p);
  return (
    <>
      {slider("brightness", s.brightness, 0.5, 1.5, 0.01, pct)}
      {slider("contrast", s.contrast, 0.5, 1.5, 0.01, pct)}
      {slider("saturation", s.saturation, 0, 2, 0.01, pct)}
      {slider("temperature", s.temperature, -1, 1, 0.01, signed)}
    </>
  );
}

/** Resolusi per sisi (dibatasi plan) */
export function FaceSizeControl({ size, onSize, maxFace }: { size: number; onSize: (n: number) => void; maxFace: number }) {
  const { t } = useT();
  const s = t.skybox;
  return (
    <>
      <Segmented label={s.faceSize} value={size} onChange={onSize} options={FACE_SIZES.filter((n) => n <= maxFace).map((n) => ({ value: n, label: `${n}px` }))} />
      <p className="text-[13px] leading-relaxed text-fg-3">{s.faceSizeHint}</p>
    </>
  );
}
