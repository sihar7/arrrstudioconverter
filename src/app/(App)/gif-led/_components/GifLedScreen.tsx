"use client";

import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import Link from "next/link";
import { Check, Copy, Lock, MediaImage, Refresh, Settings, Upload } from "iconoir-react";
import { useT } from "@/hooks/useT";
import { useMeQuery } from "@/store/api/baseApi";
import { useAppSelector } from "@/store/hooks";
import { useToast } from "@/hooks/useToast";
import { ApiError, cn } from "@/lib/utils";
import PageHeader from "@/components/shared/PageHeader";
import PageLoader from "@/components/shared/PageLoader";
import CardBox, { CardHeader } from "@/components/shared/CardBox";
import { AccountPicker } from "@/components/shared/RobloxAccounts";
import Button from "@/components/ui/Button";
import Segmented from "@/components/ui/Segmented";
import { checkOperation, faceDataUrl, fetchTextureId, uploadDecal } from "../../skybox/_service/skybox.service";
import { buildCode, decodeGif, freeDecoded, gifSupported, MAX_SOURCE_BYTES, plan, renderSheets, validCode, type Decoded, type Plan } from "../_lib/gifSheet";

/**
 * GIF ke Roblox (khusus admin): GIF dipecah jadi sprite sheet di browser → upload ke akun Roblox aktif →
 * kode AG1 untuk Admin Panel Club Kit React > Drone & LED. Tidak ada endpoint baru: memakai upload
 * Decal + pencarian Texture yang sama dengan Skybox.
 */
export default function GifLedScreen() {
  const { t } = useT();
  const { data: me, isLoading } = useMeQuery();
  if (isLoading) return <PageLoader />;
  if (!me?.user?.isAdmin) return <AdminOnly title={t.gifLed.adminOnly} body={t.gifLed.adminOnlyBody} />;
  return <Tool />;
}

function AdminOnly({ title, body }: { title: string; body: string }) {
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <span className="mx-auto grid size-14 place-items-center rounded-l border border-line/60 bg-surface text-fg-3">
        <Lock width={24} height={24} />
      </span>
      <h1 className="mt-6 font-display text-[26px] font-bold tracking-[-0.02em]">{title}</h1>
      <p className="mx-auto mt-3 max-w-sm text-[15px] leading-relaxed text-fg-2">{body}</p>
    </div>
  );
}

type SheetState = { status: "idle" | "uploading" | "processing" | "texture" | "done" | "error"; decalId?: string; imageId?: string; error?: string };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const WIDTH_OPTS = [0, 384, 256, 192] as const; // 0 = otomatis
const FPS_OPTS = [10, 15, 20, 30] as const;

function Tool() {
  const { t, f } = useT();
  const g = t.gifLed;
  const toast = useToast();
  const roblox = useAppSelector((st) => st.roblox);
  const hasKey = Boolean(roblox.apiKey && roblox.creatorId);

  const [file, setFile] = useState<File | null>(null);
  const [decoded, setDecoded] = useState<Decoded | null>(null);
  const [width, setWidth] = useState<number>(0);
  const [fpsCap, setFpsCap] = useState<number>(20);
  const [fit, setFit] = useState<"cover" | "contain">("cover");
  const [p, setP] = useState<Plan | null>(null);
  const [sheets, setSheets] = useState<Blob[]>([]);
  const [up, setUp] = useState<SheetState[]>([]);
  const [busy, setBusy] = useState(false);
  const [decoding, setDecoding] = useState(false);
  const [copied, setCopied] = useState(false);
  const [drag, setDrag] = useState(false);
  const alive = useRef(true);
  const decodedRef = useRef<Decoded | null>(null);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      freeDecoded(decodedRef.current);
    };
  }, []);

  const load = useCallback(
    async (fl: File) => {
      if (!/gif$/i.test(fl.type) && !/\.gif$/i.test(fl.name)) return toast(g.onlyGif, "err");
      if (fl.size > MAX_SOURCE_BYTES) return toast(g.tooBig, "err");
      if (!gifSupported()) return toast(g.unsupported, "err");
      setDecoding(true);
      try {
        const d = await decodeGif(fl);
        if (!alive.current) return freeDecoded(d);
        freeDecoded(decodedRef.current);
        decodedRef.current = d;
        setFile(fl);
        setDecoded(d);
        setUp([]);
      } catch {
        toast(g.decodeFail, "err");
      } finally {
        if (alive.current) setDecoding(false);
      }
    },
    [g, toast],
  );

  // rencana + sheet dihitung ulang saat GIF/ukuran/fps berubah; hasil upload lama jadi tidak berlaku
  useEffect(() => {
    if (!decoded) return;
    let cancel = false;
    const next = plan(decoded, { width: width || null, fpsCap });
    void renderSheets(decoded, next).then((b) => {
      if (cancel) return;
      setP(next);
      setSheets(b);
      setUp(b.map(() => ({ status: "idle" })));
    });
    return () => {
      cancel = true;
    };
  }, [decoded, width, fpsCap]);

  const mark = (i: number, s: SheetState) => setUp((prev) => prev.map((x, k) => (k === i ? s : x)));
  const errText = (e: unknown) => (e instanceof ApiError ? e.message : String(e));

  const uploadAll = async () => {
    if (!p || !hasKey || !sheets.length) return;
    setBusy(true);
    const base = (file?.name.replace(/\.gif$/i, "") || "LED").slice(0, 32);
    for (let i = 0; i < sheets.length; i++) {
      if (!alive.current) return;
      if (up[i]?.status === "done") continue;
      try {
        mark(i, { status: "uploading" });
        let res = await uploadDecal({
          apiKey: roblox.apiKey,
          creatorType: roblox.creatorType,
          creatorId: roblox.creatorId,
          displayName: `LED ${base} ${i + 1}/${sheets.length}`.slice(0, 50),
          image: await faceDataUrl(sheets[i]),
        });
        mark(i, { status: "processing" });
        for (let k = 0; !res.assetId && res.operationId && k < 30 && alive.current; k++) {
          await sleep(2000);
          res = await checkOperation(roblox.apiKey, res.operationId);
        }
        if (!res.assetId) throw new Error("timeout");
        const decalId = res.assetId;
        mark(i, { status: "texture", decalId });
        let imageId: string | null = null;
        for (let k = 0; k < 20 && alive.current && !imageId; k++) {
          imageId = (await fetchTextureId(roblox.apiKey, decalId)).imageId;
          if (!imageId) await sleep(3000);
        }
        if (!imageId) throw new Error(g.texturePending);
        mark(i, { status: "done", decalId, imageId });
      } catch (e) {
        mark(i, { status: "error", error: errText(e) });
        if (e instanceof ApiError && (e.status === 400 || e.status === 401 || /scope|API key/i.test(e.message))) {
          toast(e.message, "err");
          break;
        }
      }
    }
    if (alive.current) setBusy(false);
  };

  const ids = up.map((u) => u.imageId).filter(Boolean) as string[];
  const code = p && ids.length === sheets.length && sheets.length > 0 ? buildCode(ids, p) : "";
  const codeOk = code !== "" && validCode(code);
  useEffect(() => {
    if (codeOk) toast(g.ready, "ok");
  }, [codeOk, g.ready, toast]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard ditolak — kode tetap bisa diseleksi manual */
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDrag(false);
    const fl = e.dataTransfer.files?.[0];
    if (fl) void load(fl);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow={g.eyebrow} title={g.title} sub={g.sub} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        {/* Monitor LED: pratinjau memutar SHEET hasil (persis yang tampil di Roblox) */}
        <CardBox>
          <CardHeader title={g.monitor} aside={p ? <span className="font-mono text-[12px] text-fg-3 tabular-nums">{f(g.planInfo, { n: p.picked.length, fps: p.fps, s: p.sheets, w: p.fw, h: p.fh })}</span> : undefined} />
          <div className="p-5">
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setDrag(true);
              }}
              onDragLeave={() => setDrag(false)}
              onDrop={onDrop}
              className={cn(
                "group relative block aspect-video cursor-pointer overflow-hidden rounded-[10px] bg-black ring-1 ring-inset ring-fg/[0.08] transition-shadow",
                drag && "ring-2 ring-accent",
              )}
            >
              <input type="file" accept="image/gif" className="sr-only" onChange={(e) => e.target.files?.[0] && void load(e.target.files[0])} />
              {p && sheets.length ? (
                <LedPlayer sheets={sheets} plan={p} fit={fit} />
              ) : (
                <span className="absolute inset-0 grid place-items-center text-center">
                  <span className="flex flex-col items-center gap-3 px-6">
                    <MediaImage width={28} height={28} className="text-white/50" />
                    <span className="text-[15px] font-semibold text-white/85">{decoding ? g.decoding : g.drop}</span>
                    <span className="max-w-xs text-[13px] leading-relaxed text-white/50">{g.dropSub}</span>
                  </span>
                </span>
              )}
              {/* kisi piksel LED tipis */}
              <span aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.16] [background-image:linear-gradient(rgb(0_0_0/0.9)_1px,transparent_1px),linear-gradient(90deg,rgb(0_0_0/0.9)_1px,transparent_1px)] [background-size:3px_3px]" />
            </label>
            {p && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <Segmented label={g.fit} size="sm" value={fit} onChange={setFit} options={[{ value: "cover", label: g.fitCover }, { value: "contain", label: g.fitContain }]} />
                <label className="cursor-pointer text-[13px] font-semibold text-fg-2 underline-offset-4 hover:text-fg hover:underline">
                  <input type="file" accept="image/gif" className="sr-only" onChange={(e) => e.target.files?.[0] && void load(e.target.files[0])} />
                  {g.replace}
                </label>
              </div>
            )}
          </div>
        </CardBox>

        <div className="flex flex-col gap-6">
          <CardBox>
            <CardHeader title={g.settings} step={1} />
            <div className="flex flex-col gap-4 p-5">
              <Segmented label={g.size} value={width} onChange={setWidth} options={WIDTH_OPTS.map((w) => ({ value: w, label: w ? `${w}px` : g.auto }))} />
              <Segmented label={g.fpsCap} value={fpsCap} onChange={setFpsCap} options={FPS_OPTS.map((v) => ({ value: v, label: `${v} fps` }))} />
              <p className="text-[12.5px] leading-relaxed text-fg-3">{g.settingsNote}</p>
            </div>
          </CardBox>

          <CardBox>
            <CardHeader title={g.upload} step={2} aside={<AccountPicker />} />
            <div className="flex flex-col gap-4 p-5">
              {!hasKey ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded bg-fg/[0.05] px-4 py-3">
                  <p className="text-[13.5px] text-fg-2">{g.needKey}</p>
                  <Link href="/settings" className="inline-flex h-9 items-center gap-2 rounded-full bg-fg/[0.1] px-4 text-[13.5px] font-semibold hover:bg-fg/[0.15]">
                    <Settings width={16} height={16} /> {g.openSettings}
                  </Link>
                </div>
              ) : (
                <>
                  <ol className="flex flex-col gap-1.5">
                    {sheets.map((_, i) => {
                      const u = up[i] ?? { status: "idle" };
                      return (
                        <li key={i} title={u.error} className="flex items-center justify-between gap-3 rounded-s bg-fg/[0.05] px-3 py-2">
                          <span className="font-mono text-[12.5px] text-fg-2">{f(g.sheetN, { n: i + 1, of: sheets.length })}</span>
                          <span className={cn("truncate text-[12.5px] font-semibold", u.status === "done" ? "text-ok" : u.status === "error" ? "text-err" : "text-fg-3")}>
                            {u.status === "done" ? u.imageId : g.status[u.status]}
                          </span>
                        </li>
                      );
                    })}
                    {!sheets.length && <li className="text-[13px] text-fg-3">{g.needGif}</li>}
                  </ol>
                  <Button variant="primary" icon={up.some((u) => u.status === "error") ? <Refresh width={18} height={18} /> : <Upload width={18} height={18} />} loading={busy} disabled={!sheets.length || busy || codeOk} onClick={() => void uploadAll()}>
                    {up.some((u) => u.status === "error") ? g.retry : g.uploadAll}
                  </Button>
                </>
              )}
            </div>
          </CardBox>

          <CardBox>
            <CardHeader title={g.code} step={3} />
            <div className="flex flex-col gap-3 p-5">
              <div className={cn("break-all rounded-s px-3 py-3 font-mono text-[12.5px] leading-relaxed", codeOk ? "bg-fg/[0.07] text-fg" : "bg-fg/[0.04] text-fg-3")}>{codeOk ? code : g.codeEmpty}</div>
              <Button variant="tonal" icon={copied ? <Check width={18} height={18} /> : <Copy width={18} height={18} />} disabled={!codeOk} onClick={() => void copy()}>
                {copied ? g.copied : g.copy}
              </Button>
              <ol className="mt-1 flex flex-col gap-2">
                {g.steps.map((s, i) => (
                  <li key={i} className="flex gap-3 text-[13.5px] leading-relaxed text-fg-2">
                    <span aria-hidden="true" className="grid size-5 shrink-0 place-items-center rounded-full bg-fg/[0.08] text-[11px] font-semibold tabular-nums">
                      {i + 1}
                    </span>
                    {s}
                  </li>
                ))}
              </ol>
            </div>
          </CardBox>
        </div>
      </div>
    </div>
  );
}

/** Memutar sheet hasil di canvas dengan fps rencana; berhenti saat tab tersembunyi / reduce motion */
function LedPlayer({ sheets, plan: p, fit }: { sheets: Blob[]; plan: Plan; fit: "cover" | "contain" }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let raf = 0;
    let stopped = false;
    let bitmaps: ImageBitmap[] = [];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = canvas.getContext("2d")!;
    const per = p.cols * p.rows;
    const draw = (frame: number) => {
      // ukuran buffer hanya diubah saat elemen berubah ukuran (set tiap frame = alokasi ulang)
      const cw = Math.round(canvas.clientWidth * devicePixelRatio);
      const ch = Math.round(canvas.clientHeight * devicePixelRatio);
      if (canvas.width !== cw) canvas.width = cw;
      if (canvas.height !== ch) canvas.height = ch;
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, cw, ch);
      const s = Math.floor(frame / per);
      const l = frame % per;
      const bmp = bitmaps[s];
      if (!bmp) return;
      const scale = fit === "cover" ? Math.max(cw / p.fw, ch / p.fh) : Math.min(cw / p.fw, ch / p.fh);
      const w = p.fw * scale;
      const h = p.fh * scale;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(bmp, (l % p.cols) * p.fw, Math.floor(l / p.cols) * p.fh, p.fw, p.fh, (cw - w) / 2, (ch - h) / 2, w, h);
    };
    void Promise.all(sheets.map((b) => createImageBitmap(b))).then((bm) => {
      if (stopped) return bm.forEach((x) => x.close());
      bitmaps = bm;
      const t0 = performance.now();
      const loop = (now: number) => {
        if (stopped) return;
        if (!document.hidden) draw(Math.floor(((now - t0) / 1000) * p.fps) % p.picked.length);
        raf = requestAnimationFrame(loop);
      };
      if (reduce) draw(0);
      else raf = requestAnimationFrame(loop);
    });
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      bitmaps.forEach((b) => b.close());
    };
  }, [sheets, p, fit]);
  return <canvas ref={ref} className="absolute inset-0 size-full" />;
}
