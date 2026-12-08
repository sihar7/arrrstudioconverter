"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Download, MediaImagePlus, Trash, Undo, Upload, WarningTriangle } from "iconoir-react";
import { cn } from "@/lib/utils";
import { useT } from "@/hooks/useT";
import { useToast } from "@/hooks/useToast";
import Button from "@/components/ui/Button";
import { buttonClass } from "@/components/ui/buttonStyles";
import Segmented from "@/components/ui/Segmented";
import DropZone from "@/components/shared/ImageDropZone";
import { ActionBar, Drawer, DrawerGroup, HeroLink, ReplaceButton, Stage, Status, ToolTop, UploadHero } from "@/components/imagetools/Studio";
import { useSkyRenderer } from "../_hooks/useSkyRenderer";
import { useMeQuery } from "@/store/api/baseApi";
import { usePlans } from "@/hooks/usePlans";
import { DEFAULT_ADJUST, edgeMismatch, imageDataToPng, loadBitmap, type SkyAdjust } from "../_lib/skyGl";
import { FACE_PROP, FACES, guessFace, type FaceId } from "../_lib/skyMath";
import { makeZip, saveBlob } from "../_lib/zip";
import { analyzeAtmosphere, atmosphereRbxmx, atmosphereScript, type SkyAtmosphere } from "../_lib/atmosphere";
import SkyPreview from "./SkyPreview";
import FaceCross from "./FaceCross";
import { ColorControls, DirectionControls, FaceSizeControl } from "./AdjustPanel";
import InstallCard from "./InstallCard";
import AtmospherePanel from "./AtmospherePanel";
import { ProjectionOptions, SourceLine, type SourceInfo } from "./InputCard";
import PreviewEmpty from "./PreviewEmpty";
import PromptPanel from "./PromptPanel";

// 4096 per sisi (panorama 16384) hanya untuk plan dengan skyboxMaxFace ≥ 4096 (admin)
const MERGE_SIZES = [512, 1024, 2048, 4096] as const;
type Mode = "convert" | "merge" | "prompt";
type FaceFile = { blob: Blob; url: string };
interface Result {
  key: string;
  faces: Record<FaceId, FaceFile>;
}
export type MergeSlot = { name: string; url: string; bitmap: ImageBitmap };

const isImage = (f: File) => /^image\/(png|jpeg|webp)$/.test(f.type);
const baseName = (n: string) => n.replace(/\.[a-z0-9]+$/i, "").replace(/[^\w-]+/g, "-").slice(0, 40) || "skybox";
const yieldFrame = () => new Promise((r) => requestAnimationFrame(() => r(null)));

export default function SkyboxScreen() {
  const { t, f } = useT();
  const s = t.skybox;
  const toast = useToast();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { renderer, error } = useSkyRenderer(canvasRef);

  const [mode, setMode] = useState<Mode>("convert");
  const [source, setSource] = useState<SourceInfo | null>(null);
  const [adjust, setAdjust] = useState<SkyAdjust>(DEFAULT_ADJUST);
  const [size, setSize] = useState(1024);
  // Admin: sisi s/d 4096 + panorama sumber s/d 16384 (bila GPU mampu) supaya sisi 4096 benar-benar tajam
  const { data: me } = useMeQuery();
  const maxFace = usePlans().plans[me?.plan?.id ?? "free"].skyboxMaxFace;
  useEffect(() => {
    renderer?.setTextureCap(maxFace >= 4096 ? 16384 : 8192);
  }, [renderer, maxFace]);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);
  const [sourceId, setSourceId] = useState(0);
  const [flat, setFlat] = useState(false);
  const [seam, setSeam] = useState(false);
  const [slots, setSlots] = useState<Partial<Record<FaceId, MergeSlot>>>({});
  const [merged, setMerged] = useState<FaceFile | null>(null);
  const [mergeReady, setMergeReady] = useState(false);
  const [mergeSize, setMergeSize] = useState(1024);

  const convertBmp = useRef<ImageBitmap | null>(null);
  const mergeBmp = useRef<ImageBitmap | null>(null);
  const urls = useRef(new Set<string>());

  const track = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    urls.current.add(url);
    return url;
  };
  const release = (url?: string) => {
    if (!url) return;
    URL.revokeObjectURL(url);
    urls.current.delete(url);
  };

  // Lepas semua object URL & bitmap saat halaman ditinggal (tanpa kebocoran memori)
  useEffect(() => {
    const set = urls.current;
    return () => {
      set.forEach((u) => URL.revokeObjectURL(u));
      set.clear();
      convertBmp.current?.close();
      mergeBmp.current?.close();
    };
  }, []);

  const replaceResult = (next: Result | null) =>
    setResult((prev) => {
      if (prev) FACES.forEach((face) => release(prev.faces[face].url));
      return next;
    });

  const resultKey = JSON.stringify([adjust, size, sourceId, flat, seam]);
  const stale = Boolean(result && result.key !== resultKey);

  const hasSource = mode === "convert" ? Boolean(source) : mergeReady;

  // ---------- Convert ----------
  const loadConvert = async (file: File) => {
    if (!isImage(file)) return toast(s.notImage, "err");
    if (!renderer) return toast(s.noWebgl, "err");
    try {
      const { bitmap, scaled, original } = await loadBitmap(file, renderer.maxTexture);
      convertBmp.current?.close();
      convertBmp.current = bitmap;
      // Rasio jauh dari 2:1 → otomatis mode gambar biasa (bisa diganti manual)
      const isFlat = Math.abs(original.w / original.h - 2) > 0.25;
      renderer.setFlat(isFlat);
      setFlat(isFlat);
      // Tepi kiri-kanan tidak menyambung → rapikan sambungan otomatis (bisa dimatikan)
      const needSeam = !isFlat && edgeMismatch(bitmap) > 14;
      renderer.setSeam(needSeam);
      setSeam(needSeam);
      renderer.setSource(bitmap);
      replaceResult(null);
      release(source?.thumb);
      setSource({ name: file.name, bytes: file.size, thumb: track(file), w: bitmap.width, h: bitmap.height, scaled, original });
      setSourceId((n) => n + 1);
      setVersion((v) => v + 1);
    } catch {
      toast(s.openFail, "err");
    }
  };

  const clearConvert = () => {
    release(source?.thumb);
    convertBmp.current?.close();
    convertBmp.current = null;
    replaceResult(null);
    setSource(null);
  };

  // Convert otomatis: 6 sisi dirender ulang ±0.5 dtk setelah sumber/pengaturan terakhir berubah (tanpa tombol).
  // Render yang tersusul perubahan baru dibuang di tengah jalan.
  const renderKey = useRef("");
  useEffect(() => {
    // Kembali dari tab lain tanpa perubahan → hasil lama masih berlaku
    if (!renderer || !source || mode !== "convert" || result?.key === resultKey) return;
    const key = resultKey;
    renderKey.current = key;
    const timer = setTimeout(async () => {
      setBusy(true);
      const faces = {} as Record<FaceId, FaceFile>;
      try {
        for (const face of FACES) {
          const blob = await imageDataToPng(renderer.renderFace(face, size, adjust));
          faces[face] = { blob, url: track(blob) };
          await yieldFrame(); // beri napas ke UI di antara sisi
          if (renderKey.current !== key) throw new Error("superseded");
        }
        replaceResult({ key, faces });
      } catch (e) {
        FACES.forEach((face) => release(faces[face]?.url));
        if ((e as Error).message !== "superseded") toast(s.convertFail, "err");
      } finally {
        if (renderKey.current === key) setBusy(false);
        setVersion((v) => v + 1); // render ulang preview setelah pakai framebuffer offscreen
      }
    }, 500);
    return () => clearTimeout(timer);
    // resultKey sudah mewakili adjust, size, sumber, flat & seam
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [renderer, resultKey, mode]);

  // Atmosphere: otomatis dari warna langit hasil convert, bisa diatur; ikut ZIP, script & .rbxmx
  const [atmoAuto, setAtmoAuto] = useState<SkyAtmosphere | null>(null);
  const [atmoEdit, setAtmoEdit] = useState<SkyAtmosphere | null>(null);
  const [atmoOn, setAtmoOn] = useState(true);
  const analyzedSource = useRef(-1);
  const atmoAutoRef = useRef<SkyAtmosphere | null>(null);
  useEffect(() => {
    if (!result) return;
    let alive = true;
    analyzeAtmosphere(result.faces).then(
      (a) => {
        if (!alive) return;
        // Render ulang karena slider: nilai yang sudah diatur manual dipertahankan; gambar baru → mulai dari otomatis
        const fresh = analyzedSource.current !== sourceId;
        analyzedSource.current = sourceId;
        setAtmoEdit((prev) => (fresh || !prev || JSON.stringify(prev) === JSON.stringify(atmoAutoRef.current) ? a : prev));
        atmoAutoRef.current = a;
        setAtmoAuto(a);
      },
      () => alive && setAtmoAuto(null),
    );
    return () => {
      alive = false;
    };
  }, [result, sourceId]);
  const atmosphere = result && atmoOn ? atmoEdit : null;

  const downloadZip = async () => {
    if (!result) return;
    const text = (s: string) => new Blob([s], { type: "text/plain" });
    const zip = await makeZip([
      ...FACES.map((face) => ({ name: `${FACE_PROP[face]}.png`, blob: result.faces[face].blob })),
      ...(atmosphere
        ? [
            { name: "Lighting.rbxmx", blob: text(atmosphereRbxmx(atmosphere, baseName(source?.name ?? "Lighting"))) },
            { name: "Lighting.lua", blob: text(atmosphereScript(atmosphere)) },
          ]
        : []),
    ]);
    saveBlob(zip, `${baseName(source?.name ?? "skybox")}-skybox.zip`);
  };

  // ---------- Gabung 6 sisi ----------
  const addMergeFiles = async (files: File[], target?: FaceId) => {
    const images = files.filter(isImage);
    if (images.length < files.length) toast(s.notImage, "err");
    let unknown = 0;
    const next: Partial<Record<FaceId, MergeSlot>> = {};
    for (const file of images) {
      const face = target ?? guessFace(file.name);
      if (!face) {
        unknown++;
        continue;
      }
      try {
        const { bitmap } = await loadBitmap(file, 2048);
        next[face] = { name: file.name, url: track(file), bitmap };
      } catch {
        toast(s.openFail, "err");
      }
      if (target) break;
    }
    if (unknown) toast(f(s.unknownFace, { n: unknown }), "info");
    if (!Object.keys(next).length) return;
    for (const face of Object.keys(next) as FaceId[]) {
      release(slots[face]?.url);
      slots[face]?.bitmap.close();
    }
    const updated = { ...slots, ...next };
    setSlots(updated);
    await rebuildMerge(updated);
  };

  const clearSlot = (face: FaceId) => {
    release(slots[face]?.url);
    slots[face]?.bitmap.close();
    const rest = { ...slots };
    delete rest[face];
    setSlots(rest);
    void rebuildMerge(rest);
  };

  // Preview gabungan (resolusi sedang) setiap slot berubah
  async function rebuildMerge(next: Partial<Record<FaceId, MergeSlot>>) {
    if (!renderer) return;
    const filled = FACES.filter((face) => next[face]);
    setMerged((prev) => {
      release(prev?.url);
      return null;
    });
    if (!filled.length) {
      mergeBmp.current?.close();
      mergeBmp.current = null;
      setMergeReady(false);
      return;
    }
    const bitmaps = Object.fromEntries(filled.map((face) => [face, next[face]!.bitmap]));
    const bmp = await createImageBitmap(renderer.mergeFaces(bitmaps, Math.min(4096, renderer.maxTexture)));
    mergeBmp.current?.close();
    mergeBmp.current = bmp;
    renderer.setSource(bmp);
    setMergeReady(true);
    setVersion((v) => v + 1);
  }

  // Ganti mode = ganti tekstur sumber preview
  const changeSeam = (v: boolean) => {
    setSeam(v);
    renderer?.setSeam(v);
    setVersion((n) => n + 1);
  };

  const changeFlat = (v: boolean) => {
    setFlat(v);
    renderer?.setFlat(v);
    setVersion((n) => n + 1);
  };

  const switchMode = (m: Mode) => {
    setMode(m);
    // panorama gabungan selalu 360°; sumber convert memakai pilihan jenis gambar
    renderer?.setFlat(m === "convert" ? flat : false);
    renderer?.setSeam(m === "convert" ? seam : false);
    const bmp = m === "convert" ? convertBmp.current : m === "merge" ? mergeBmp.current : null;
    if (renderer && bmp) {
      renderer.setSource(bmp);
      setVersion((v) => v + 1);
    }
  };

  const exportMerge = async (faceSize: number) => {
    if (!renderer) return;
    setBusy(true);
    try {
      const bitmaps = Object.fromEntries(FACES.filter((face) => slots[face]).map((face) => [face, slots[face]!.bitmap]));
      const blob = await imageDataToPng(renderer.mergeFaces(bitmaps, faceSize * 4));
      setMerged((prev) => {
        release(prev?.url);
        return { blob, url: track(blob) };
      });
      toast(s.mergeDone, "ok");
    } catch {
      toast(s.convertFail, "err");
    } finally {
      setBusy(false);
      setVersion((v) => v + 1);
    }
  };

  const sendMergedToConvert = async () => {
    if (!merged) return;
    await loadConvert(new File([merged.blob], "panorama.png", { type: "image/png" }));
    setMode("convert");
  };

  // ---------- Tampilan ----------
  const errorText = error === "webgl" ? s.noWebgl : error === "lost" ? s.contextLost : null;
  const filled = Object.keys(slots).length;
  const dirty = JSON.stringify(adjust) !== JSON.stringify(DEFAULT_ADJUST);
  const working = busy || stale;
  const empty = mode === "convert" && !source;

  const overlay = errorText ? (
    <div className="absolute inset-0 grid place-items-center p-6 text-center">
      <p className="flex max-w-sm items-start gap-2 text-[14px] leading-relaxed text-fg-2">
        <WarningTriangle width={18} height={18} className="mt-0.5 shrink-0 text-warn" /> {errorText}
      </p>
    </div>
  ) : mode === "merge" && !mergeReady ? (
    <DropZone multiple label={s.mergeSlots} onFiles={(files) => void addMergeFiles(files)} className="absolute inset-0 grid place-items-center text-center">
      <PreviewEmpty title={s.mergeEmpty} sub={s.mergeSlotsSub} />
    </DropZone>
  ) : null;

  const removeBtn = (
    <Button variant="subtle" icon={<Trash width={18} height={18} />} onClick={clearConvert}>
      {s.remove}
    </Button>
  );

  return (
    <div className="flex flex-col">
      {mode === "prompt" && <PromptPanel onBack={() => switchMode("convert")} />}

      {/* Layar kosong = hero unggah. Jalur lain (gabung / prompt AI) di kakinya — bukan tab yang selalu tampil */}
      {empty && (
        <>
          <UploadHero
            eyebrow={s.eyebrow}
            title={s.title}
            sub={s.sub}
            cta={s.choose}
            hint={s.dropHint}
            steps={s.how}
            onFiles={(files) => void loadConvert(files[0])}
            extra={
              <>
                <HeroLink onClick={() => switchMode("merge")}>{s.goMerge}</HeroLink>
                <HeroLink onClick={() => switchMode("prompt")}>{s.goPrompt}</HeroLink>
              </>
            }
          />
          {errorText && (
            <p className="mt-4 flex items-start gap-2 text-[14px] leading-relaxed text-warn">
              <WarningTriangle width={18} height={18} className="mt-0.5 shrink-0" /> {errorText}
            </p>
          )}
        </>
      )}

      {/* Ruang kerja tetap ter-mount (hanya disembunyikan) — canvas memegang konteks WebGL */}
      <div className={cn("flex flex-col", (mode === "prompt" || empty) && "hidden")}>
        {mode === "convert" ? (
          <ToolTop
            title={s.title}
            actions={
              <>
                <ReplaceButton label={s.replace} onFiles={(files) => void loadConvert(files[0])} />
                {removeBtn}
              </>
            }
          />
        ) : (
          <ToolTop back={{ label: s.backConvert, onClick: () => switchMode("convert") }} title={s.mergeTitle} />
        )}

        <Stage>
          <SkyPreview
            canvasRef={canvasRef}
            renderer={renderer}
            adjust={mode === "convert" ? adjust : DEFAULT_ADJUST}
            atmosphere={mode === "convert" ? atmosphere : null}
            version={version}
            hasSource={hasSource && !errorText}
            overlay={overlay}
          />
          {mode === "convert" && source && (
            <div className="flex flex-col gap-6 px-1 pb-1 pt-5 sm:px-2 desk:gap-4 desk:pt-3">
              <DirectionControls adjust={adjust} onAdjust={setAdjust} disabled={Boolean(errorText)} />
              <div className="border-t border-[var(--hairline)] pt-5 desk:pt-3">
                <SourceLine source={source} flat={flat} faceSize={size} />
              </div>
            </div>
          )}
        </Stage>

        {mode === "convert" && (
          <>
            <ActionBar
              status={
                errorText ? (
                  <Status tone="warn">{errorText}</Status>
                ) : working ? (
                  <Status tone="busy">{s.converting}</Status>
                ) : result ? (
                  <Status tone="ok">{s.autoDone}</Status>
                ) : null
              }
            >
              <a href="#sky-install" className={buttonClass("outline", "md")}>
                <Upload width={18} height={18} /> {s.sendRoblox}
              </a>
              <Button variant="primary" size="lg" icon={<Download width={18} height={18} />} loading={working} disabled={!result} onClick={() => void downloadZip()}>
                {s.zip}
              </Button>
            </ActionBar>

            <Drawer title={t.imgtools.drawer} meta={dirty ? s.adjusted : undefined}>
              <div className="grid gap-x-10 gap-y-8 md:grid-cols-2 lg:grid-cols-3">
                <DrawerGroup title={s.color}>
                  <ColorControls adjust={adjust} onAdjust={setAdjust} disabled={!source || Boolean(errorText)} />
                  <Button size="sm" variant="subtle" className="w-fit px-0" icon={<Undo width={16} height={16} />} disabled={!dirty} onClick={() => setAdjust(DEFAULT_ADJUST)}>
                    {s.resetAll}
                  </Button>
                </DrawerGroup>
                <DrawerGroup title={s.projection}>
                  <ProjectionOptions flat={flat} onFlat={changeFlat} seam={seam} onSeam={changeSeam} />
                </DrawerGroup>
                <DrawerGroup title={s.faceSize}>
                  <FaceSizeControl size={size} onSize={setSize} maxFace={maxFace} />
                </DrawerGroup>
                {result && atmoAuto && atmoEdit && (
                  <DrawerGroup title={s.atmosphere} className="border-t border-[var(--hairline)] pt-6 md:col-span-2 lg:col-span-3">
                    <AtmospherePanel value={atmoEdit} auto={atmoAuto} on={atmoOn} onToggle={setAtmoOn} onChange={setAtmoEdit} />
                  </DrawerGroup>
                )}
              </div>
            </Drawer>

            {/* Hasil 6 sisi + kirim ke Roblox — bagian halaman, dipisah jarak (bukan kartu bertumpuk) */}
            <div className="mt-12 grid items-start gap-10 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] lg:gap-14 desk:mt-8 desk:gap-8">
              <section className="min-w-0">
                <h2 className="font-display text-[24px] font-medium tracking-[-0.03em] desk:text-[17px]">{s.result}</h2>
                <p className="mt-2 text-[14.5px] leading-relaxed text-fg-2 desk:text-[13px]">{s.resultSub}</p>
                <div className={cn("mt-5 transition-opacity", working && "opacity-60")}>
                  <FaceCross
                    renderTile={(face, prop) =>
                      result ? (
                        <a
                          href={result.faces[face].url}
                          download={`${prop}.png`}
                          title={f(s.downloadFace, { name: prop })}
                          className="group absolute inset-0 overflow-hidden rounded-[6px] bg-fg/[0.06] outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={result.faces[face].url} alt={s.faces[face]} className="size-full object-cover transition-transform duration-300 ease-[var(--ease)] group-hover:scale-[1.04]" />
                          <span className="absolute inset-x-1 bottom-1 truncate rounded-full bg-[#1f1f1f]/80 px-2 py-0.5 text-center text-[10.5px] font-semibold text-white sm:text-[11px]">
                            {prop.replace("Skybox", "")}
                          </span>
                        </a>
                      ) : (
                        <span className="scan-shimmer absolute inset-0 rounded-[6px] bg-fg/[0.06]" />
                      )
                    }
                  />
                </div>
              </section>
              <InstallCard faces={result?.faces ?? null} stale={working} atmosphere={atmosphere} />
            </div>
          </>
        )}

        {mode === "merge" && (
          <>
            <section className="mt-8 desk:mt-5">
              <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)]">
                <div className="min-w-0">
                  <h2 className="font-display text-[24px] font-medium tracking-[-0.03em] desk:text-[17px]">{s.mergeSlots}</h2>
                  <div className="mt-5">
                    <FaceCross
                      renderTile={(face, prop) => {
                        const slot = slots[face];
                        return (
                          <div className="group absolute inset-0">
                            <DropZone
                              label={f(s.pickFace, { name: s.faces[face] })}
                              onFiles={(files) => void addMergeFiles(files, face)}
                              className={cn(
                                "absolute inset-0 overflow-hidden rounded-[6px]",
                                slot ? "bg-fg/[0.06]" : "border-[1.5px] border-dashed border-line-2 hover:border-fg",
                              )}
                            >
                              {slot ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={slot.url} alt={s.faces[face]} className="size-full object-cover" />
                              ) : (
                                <span className="grid size-full place-items-center text-fg-3">
                                  <MediaImagePlus width={18} height={18} />
                                </span>
                              )}
                              <span className="absolute inset-x-1 bottom-1 truncate rounded-full bg-[#1f1f1f]/80 px-2 py-0.5 text-center text-[10.5px] font-semibold text-white sm:text-[11px]">
                                {prop.replace("Skybox", "")}
                              </span>
                            </DropZone>
                            {slot && (
                              <button
                                type="button"
                                aria-label={f(s.clearFace, { name: s.faces[face] })}
                                title={f(s.clearFace, { name: s.faces[face] })}
                                onClick={() => clearSlot(face)}
                                className="absolute right-1 top-1 grid size-7 cursor-pointer place-items-center rounded-full bg-[#1f1f1f]/80 text-white opacity-0 transition-opacity hover:bg-[#1f1f1f] focus-visible:opacity-100 group-hover:opacity-100 max-[1023px]:opacity-100"
                              >
                                <Trash width={13} height={13} />
                              </button>
                            )}
                          </div>
                        );
                      }}
                    />
                  </div>
                </div>
                {merged && (
                  <div className="rise min-w-0">
                    <h2 className="font-display text-[24px] font-medium tracking-[-0.03em] desk:text-[17px]">{s.mergeDone}</h2>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={merged.url} alt={s.mergeDone} className="mt-5 aspect-[2/1] w-full rounded-[12px] bg-fg/[0.06] object-cover" />
                  </div>
                )}
              </div>
            </section>

            <ActionBar
              status={
                busy ? (
                  <Status tone="busy">{s.merging}</Status>
                ) : merged ? (
                  <Status tone="ok">{f(s.mergeDoneSize, { w: mergeSize * 4, h: mergeSize * 2 })}</Status>
                ) : (
                  <Status tone={filled === 6 ? "ok" : "muted"}>{f(s.mergeReady, { n: filled })}</Status>
                )
              }
            >
              {merged ? (
                <>
                  <Button variant="outline" iconRight={<ArrowRight width={16} height={16} />} onClick={() => void sendMergedToConvert()}>
                    {s.useInConvert}
                  </Button>
                  <Button variant="primary" size="lg" icon={<Download width={18} height={18} />} onClick={() => saveBlob(merged.blob, `skybox-panorama-${mergeSize * 4}.png`)}>
                    {s.downloadPanorama}
                  </Button>
                </>
              ) : (
                <Button variant="primary" size="lg" loading={busy} disabled={!filled} onClick={() => void exportMerge(mergeSize)}>
                  {busy ? s.merging : s.merge}
                </Button>
              )}
            </ActionBar>

            <Drawer title={t.imgtools.drawer} meta={`${mergeSize * 4}px`}>
              <DrawerGroup title={s.mergeWidth} className="max-w-md">
                <Segmented
                  label={s.mergeWidth}
                  value={mergeSize}
                  onChange={(n) => {
                    setMergeSize(n);
                    setMerged((prev) => {
                      release(prev?.url);
                      return null;
                    });
                  }}
                  options={MERGE_SIZES.filter((n) => n <= maxFace).map((n) => ({ value: n, label: `${n * 4}px` }))}
                />
                <p className="text-[13px] leading-relaxed text-fg-3">{s.mergeWidthHint}</p>
              </DrawerGroup>
            </Drawer>
          </>
        )}
      </div>
    </div>
  );
}
