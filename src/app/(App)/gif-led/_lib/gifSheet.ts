/**
 * GIF → sprite sheet untuk layar LED Club Kit React (RS/LedGif.luau).
 * Aturan SAMA dengan CLUB KIT REACT/tools/gif_sheet.py — ubah keduanya bersamaan.
 *   Kode: AG1:<imageId,..>:<kolom>x<baris>:<frame>@<fps>:<w>x<h>  (≤128 byte, ≤4 sheet, ≤256 frame, sheet ≤1024px)
 * Decode memakai WebCodecs ImageDecoder (Chromium/Electron/Firefox baru) — tanpa paket tambahan.
 */

export const SHEET = 1024;
export const MAX_FRAMES = 256;
export const MAX_SHEETS = 4;
export const WIDTHS = [384, 320, 256, 224, 192, 160, 128] as const;
export const MAX_SOURCE_BYTES = 15 * 1024 * 1024;

export interface Decoded {
  frames: ImageBitmap[];
  durations: number[]; // ms
  width: number;
  height: number;
}

export interface Plan {
  fw: number;
  fh: number;
  cols: number;
  rows: number;
  fps: number;
  picked: number[]; // indeks frame sumber
  sheets: number;
}

// Tipe minimal WebCodecs (belum ada di semua lib.dom)
interface DecodedImage {
  image: VideoFrame;
}
interface ImageDecoderLike {
  tracks: { ready: Promise<void>; selectedTrack: { frameCount: number } | null };
  completed: Promise<void>;
  decode(o: { frameIndex: number }): Promise<DecodedImage>;
  close(): void;
}
type ImageDecoderCtor = new (init: { data: ArrayBuffer | ReadableStream; type: string }) => ImageDecoderLike;

export const gifSupported = () => typeof window !== "undefined" && "ImageDecoder" in window;

export async function decodeGif(file: Blob): Promise<Decoded> {
  const Ctor = (window as unknown as { ImageDecoder?: ImageDecoderCtor }).ImageDecoder;
  if (!Ctor) throw new Error("unsupported");
  const decoder = new Ctor({ data: await file.arrayBuffer(), type: file.type || "image/gif" });
  try {
    await decoder.tracks.ready;
    await decoder.completed;
    const count = Math.min(decoder.tracks.selectedTrack?.frameCount ?? 1, 600);
    const frames: ImageBitmap[] = [];
    const durations: number[] = [];
    for (let i = 0; i < count; i++) {
      const { image } = await decoder.decode({ frameIndex: i });
      durations.push(Math.max(20, (image.duration ?? 100_000) / 1000));
      frames.push(await createImageBitmap(image)); // frame sudah dikomposit decoder (disposal GIF)
      image.close();
    }
    return { frames, durations, width: frames[0].width, height: frames[0].height };
  } finally {
    decoder.close();
  }
}

export function plan(d: Decoded, opts: { width?: number | null; fpsCap: number }): Plan {
  const n0 = d.frames.length;
  const aspect = d.width / d.height;
  let fw = 256,
    fh = 144,
    cols = 4,
    rows = 7,
    budget = 28;
  for (const w of opts.width ? [opts.width] : WIDTHS) {
    fw = Math.min(w, SHEET);
    fh = Math.max(16, Math.round(fw / aspect));
    if (fh > SHEET) {
      fh = SHEET;
      fw = Math.max(16, Math.round(fh * aspect));
    }
    cols = Math.min(16, Math.floor(SHEET / fw));
    rows = Math.min(16, Math.floor(SHEET / fh));
    budget = Math.min(MAX_FRAMES, cols * rows * MAX_SHEETS);
    if (budget >= Math.min(n0, 24) || opts.width) break;
  }
  const total = d.durations.reduce((a, b) => a + b, 0) / 1000;
  const srcFps = total > 0 ? n0 / total : 10;
  const fpsTarget = Math.min(opts.fpsCap, srcFps);
  const n = Math.max(1, Math.min(budget, Math.round(total * fpsTarget)));
  const fps = total > 0 ? Math.max(1, Math.min(30, Math.round(n / total))) : 10;
  // sampling menurut waktu → durasi loop tetap walau frame dikurangi
  const starts: number[] = [];
  let acc = 0;
  for (const dms of d.durations) {
    starts.push(acc);
    acc += dms / 1000;
  }
  const picked: number[] = [];
  let j = 0;
  for (let k = 0; k < n; k++) {
    const t = (k * total) / n;
    while (j + 1 < starts.length && starts[j + 1] <= t) j++;
    picked.push(j);
  }
  const per = cols * rows;
  const sheets = Math.ceil(picked.length / per);
  if (sheets === 1) rows = Math.ceil(picked.length / cols);
  return { fw, fh, cols, rows, fps, picked, sheets };
}

/** Gambar sheet PNG (latar hitam: transparan GIF = LED mati) */
export async function renderSheets(d: Decoded, p: Plan): Promise<Blob[]> {
  const per = p.cols * p.rows;
  const out: Blob[] = [];
  for (let s = 0; s < p.sheets; s++) {
    const c = document.createElement("canvas");
    c.width = p.cols * p.fw;
    c.height = p.rows * p.fh;
    const g = c.getContext("2d")!;
    g.fillStyle = "#000";
    g.fillRect(0, 0, c.width, c.height);
    g.imageSmoothingQuality = "high";
    p.picked.slice(s * per, (s + 1) * per).forEach((src, i) => {
      g.drawImage(d.frames[src], (i % p.cols) * p.fw, Math.floor(i / p.cols) * p.fh, p.fw, p.fh);
    });
    out.push(await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("png"))), "image/png")));
  }
  return out;
}

export const buildCode = (ids: string[], p: Plan) => `AG1:${ids.join(",")}:${p.cols}x${p.rows}:${p.picked.length}@${p.fps}:${p.fw}x${p.fh}`;

/** Validasi sama persis dengan LedGif.parse (dipakai untuk menolak kode rusak sebelum disalin) */
export function validCode(code: string): boolean {
  if (code.length > 128) return false;
  const m = /^AG1:([\d,]+):(\d+)x(\d+):(\d+)@(\d+):(\d+)x(\d+)$/.exec(code);
  if (!m) return false;
  const ids = m[1].split(",").filter(Boolean);
  const [cols, rows, frames, fps, fw, fh] = m.slice(2).map(Number);
  const inR = (v: number, lo: number, hi: number) => Number.isInteger(v) && v >= lo && v <= hi;
  if (ids.length < 1 || ids.length > MAX_SHEETS) return false;
  if (!inR(cols, 1, 16) || !inR(rows, 1, 16) || !inR(frames, 1, MAX_FRAMES) || !inR(fps, 1, 30) || !inR(fw, 16, 1024) || !inR(fh, 16, 1024)) return false;
  if (cols * fw > 1024 || rows * fh > 1024) return false;
  return frames <= cols * rows * ids.length && frames > cols * rows * (ids.length - 1);
}

export function freeDecoded(d: Decoded | null) {
  d?.frames.forEach((f) => f.close());
}
