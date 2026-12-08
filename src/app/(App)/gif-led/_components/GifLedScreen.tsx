"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Copy, Lock, Refresh, Settings, Upload } from "iconoir-react";
import { useT } from "@/hooks/useT";
import { useMeQuery } from "@/store/api/baseApi";
import { useAppSelector } from "@/store/hooks";
import { useToast } from "@/hooks/useToast";
import { ApiError, cn } from "@/lib/utils";
import PageLoader from "@/components/shared/PageLoader";
import { buttonClass } from "@/components/ui/buttonStyles";
import { Ill } from "@/components/imagetools/Fold";
import { ActionBar, Drawer, DrawerGroup, ReplaceButton, Stage, Status, ToolTop, UploadHero } from "@/components/imagetools/Studio";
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
    <div className="mx-auto flex max-w-lg flex-col items-center py-14 text-center">
      <Ill name="icon-approve" w={192} h={192} small className="w-[112px]" />
      <h1 className="mt-6 flex items-center gap-2 font-display text-[30px] font-medium tracking-[-0.03em]">
        <Lock width={22} height={22} aria-hidden="true" /> {title}
      </h1>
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

  const hasError = up.some((u) => u.status === "error");
  const doneCount = up.filter((u) => u.status === "done").length;

  if (!decoded || !p) {
    return (
      <UploadHero
        eyebrow={g.eyebrow}
        title={g.title}
        sub={g.sub}
        cta={decoding ? g.decoding : g.choose}
        hint={g.hint}
        accept="image/gif"
        busy={decoding || Boolean(decoded)}
        steps={g.how}
        onFiles={(files) => void load(files[0])}
      />
    );
  }

  return (
    <div className="flex flex-col">
      <ToolTop
        title={g.title}
        meta={
          <span className="block truncate">
            {file?.name} · {f(g.planInfo, { n: p.picked.length, fps: p.fps, s: p.sheets, w: p.fw, h: p.fh })}
          </span>
        }
        actions={<ReplaceButton label={g.replace} accept="image/gif" disabled={busy} onFiles={(files) => void load(files[0])} />}
      />

      {/* Monitor LED: pratinjau memutar SHEET hasil (persis yang tampil di Roblox) */}
      <Stage>
        <div className="relative mx-auto aspect-video w-full overflow-hidden rounded-[12px] bg-black ring-[1.5px] ring-[#1f1f1f] desk:rounded-[8px]">
          {sheets.length > 0 && <LedPlayer sheets={sheets} plan={p} fit={fit} />}
          {/* kisi piksel LED tipis */}
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.16] [background-image:linear-gradient(rgb(0_0_0/0.9)_1px,transparent_1px),linear-gradient(90deg,rgb(0_0_0/0.9)_1px,transparent_1px)] [background-size:3px_3px]" />
        </div>
      </Stage>

      <ActionBar
        status={
          !hasKey ? (
            <Status tone="warn">{g.needKey}</Status>
          ) : codeOk ? (
            <Status tone="ok">{g.ready}</Status>
          ) : busy ? (
            <Status tone="busy">{f(g.uploadingN, { n: Math.min(sheets.length, doneCount + 1), of: sheets.length })}</Status>
          ) : hasError ? (
            <Status tone="warn">{g.someFailed}</Status>
          ) : (
            <Status>{f(g.sheetsReady, { n: sheets.length })}</Status>
          )
        }
      >
        {!hasKey ? (
          <Link href="/settings" className={buttonClass("primary", "lg")}>
            <Settings width={18} height={18} /> {g.openSettings}
          </Link>
        ) : codeOk ? (
          <Button variant="primary" size="lg" icon={copied ? <Check width={18} height={18} /> : <Copy width={18} height={18} />} onClick={() => void copy()}>
            {copied ? g.copied : g.copy}
          </Button>
        ) : (
          <Button variant="primary" size="lg" icon={hasError ? <Refresh width={18} height={18} /> : <Upload width={18} height={18} />} loading={busy} disabled={!sheets.length} onClick={() => void uploadAll()}>
            {hasError ? g.retry : g.uploadAll}
          </Button>
        )}
      </ActionBar>

      <Drawer title={t.imgtools.drawer} meta={`${width ? `${width}px` : g.auto} · ${fpsCap} fps`}>
        <div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
          <DrawerGroup title={g.settings}>
            <div className="flex flex-col gap-2">
              <p className="text-[13px] font-medium text-fg-2">{g.size}</p>
              <Segmented label={g.size} value={width} onChange={setWidth} options={WIDTH_OPTS.map((w) => ({ value: w, label: w ? `${w}px` : g.auto }))} />
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-[13px] font-medium text-fg-2">{g.fpsCap}</p>
              <Segmented label={g.fpsCap} value={fpsCap} onChange={setFpsCap} options={FPS_OPTS.map((v) => ({ value: v, label: `${v} fps` }))} />
            </div>
            <p className="text-[13px] leading-relaxed text-fg-3">{g.settingsNote}</p>
          </DrawerGroup>
          <DrawerGroup title={g.fit}>
            <Segmented label={g.fit} value={fit} onChange={setFit} options={[{ value: "cover", label: g.fitCover }, { value: "contain", label: g.fitContain }]} />
            <p className="text-[13px] leading-relaxed text-fg-3">{g.dropSub}</p>
          </DrawerGroup>
        </div>
      </Drawer>

      {/* Upload per sheet + kode — bagian halaman, bukan kartu bertumpuk */}
      <div className="mt-12 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] desk:mt-8 desk:gap-6">
        <section className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-[24px] font-medium tracking-[-0.03em] desk:text-[17px]">{g.upload}</h2>
            <AccountPicker />
          </div>
          <ol className="mt-4">
            {sheets.map((_, i) => {
              const u = up[i] ?? { status: "idle" };
              return (
                <li key={i} title={u.error} className="flex min-h-11 items-center justify-between gap-3 border-b border-[var(--hairline)] text-[13.5px]">
                  <span className="font-mono text-fg-2">{f(g.sheetN, { n: i + 1, of: sheets.length })}</span>
                  <span className={cn("truncate font-semibold", u.status === "done" ? "text-ok" : u.status === "error" ? "text-err" : "text-fg-3")}>
                    {u.status === "done" ? u.imageId : g.status[u.status]}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
        <section className="min-w-0 rounded-[18px] bg-ink p-5 text-ink-fg sm:p-7 desk:rounded-[12px] desk:p-4">
          <h2 className="font-display text-[20px] font-medium tracking-[-0.02em] desk:text-[15px]">{g.code}</h2>
          <p className={cn("mt-4 select-all break-all font-mono text-[12.5px] leading-relaxed", codeOk ? "text-ink-fg" : "text-ink-fg-2")}>{codeOk ? code : g.codeEmpty}</p>
          <ol className="mt-5 flex flex-col gap-2.5 border-t border-white/10 pt-5">
            {g.steps.map((st, i) => (
              <li key={i} className="flex gap-3 text-[13.5px] leading-relaxed text-ink-fg-2">
                <span aria-hidden="true" className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand text-[11px] font-bold tabular-nums text-on-brand">
                  {i + 1}
                </span>
                {st}
              </li>
            ))}
          </ol>
        </section>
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
