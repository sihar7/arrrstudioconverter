import { PLAN_IDS, type PlanId, type PlanLimits, type PublicPlanId, type TokenRules } from "@/lib/schemas/plans";
import { fmt } from "@/utils/i18n";
import type { Dictionary } from "@/utils/languages/id";

// Ringkasan plan untuk halaman Harga — semua diturunkan dari batas plan efektif (usePlans), bukan teks hardcode.
// Kartu: 3 angka utama + maks 3 hal yang baru terbuka dibanding plan di bawahnya. Tabel: semua batas berdampingan.

type Plans = Record<PlanId, PlanLimits>;

const minutesLabel = (sec: number, t: Dictionary) => {
  const m = Math.floor(sec / 60);
  return m >= 60 && m % 60 === 0 ? fmt(t.pricing.spec.hours, { n: m / 60 }) : fmt(t.pricing.spec.minutes, { n: m });
};

/** Tiga angka yang membedakan tiap tingkat: token, durasi video, kualitas */
export function planSpecs(p: PlanLimits, t: Dictionary, tokens: TokenRules) {
  const s = t.pricing.spec;
  return [
    { label: s.tokens, value: p.tokens == null ? s.unlimited : fmt(s.tokensVal, { n: p.tokens, hours: tokens.windowHours }) },
    { label: s.video, value: minutesLabel(p.maxDurationSec, t) },
    { label: s.quality, value: `${p.maxBitrate} kbps` },
  ];
}

/** Plan publik satu tingkat di bawah (null untuk Free) */
export const prevPlan = (id: PublicPlanId): PublicPlanId | null => {
  const i = PLAN_IDS.indexOf(id);
  return i > 0 ? PLAN_IDS[i - 1] : null;
};

/** Hal yang baru terbuka dibanding plan di bawahnya, urut dari yang paling terasa; maks `max` */
export function planUnlocks(id: PublicPlanId, plans: Plans, t: Dictionary, max = 3): string[] {
  const prev = prevPlan(id);
  if (!prev) return [];
  const p = plans[id];
  const q = plans[prev];
  const f = t.pricing.features;
  const gained = (e: PlanLimits["effects"][number]) => p.effects.includes(e) && !q.effects.includes(e);
  const out: (string | false)[] = [
    gained("master") && f.master,
    gained("spatial8d") && f.spatial8d,
    (gained("eq") || gained("reverb")) && t.pricing.eqReverb,
    p.albumSplit && !q.albumSplit && f.albumSplit,
    p.priority && !q.priority && f.priority,
    p.bulkRoblox !== q.bulkRoblox && (q.bulkRoblox === 0 || p.bulkRoblox == null) && (p.bulkRoblox == null ? f.bulkUnlimited : fmt(f.bulkMax, { n: p.bulkRoblox })),
    p.batchImport > 0 && q.batchImport === 0 && fmt(f.batchImport, { n: p.batchImport }),
    p.imageAi === "pro" && q.imageAi !== "pro" && f.imageAiPro,
    p.skyboxMaxFace >= 4096 && q.skyboxMaxFace < 4096 && f.skybox4k,
    p.library !== q.library && (p.library === "full" ? f.libraryFull : f.libraryBasic),
    p.imageBg === "full" && q.imageBg !== "full" && f.imageBgFull,
  ];
  return out.filter((x): x is string => Boolean(x)).slice(0, max);
}

export type CompareValue = string | boolean;
export interface CompareGroup {
  title: string;
  rows: { label: string; values: Record<PublicPlanId, CompareValue> }[];
}

/** Tabel perbandingan lengkap — satu baris per batas, nilai per plan (boolean = ✓ / —) */
export function compareGroups(plans: Plans, t: Dictionary, tokens: TokenRules): CompareGroup[] {
  const c = t.pricing.compare;
  const v = c.vals;
  const r = c.rows;
  const row = (label: string, pick: (p: PlanLimits) => CompareValue) => ({
    label,
    values: Object.fromEntries(PLAN_IDS.map((id) => [id, pick(plans[id])])) as Record<PublicPlanId, CompareValue>,
  });
  const px = (n: number) => `${n}px (${n >= 4096 ? "4K" : n >= 2560 ? "2K" : "HD"})`;

  return [
    {
      title: c.groups.convert,
      rows: [
        row(r.tokens, (p) => (p.tokens == null ? v.unlimited : fmt(t.pricing.spec.tokensVal, { n: p.tokens, hours: tokens.windowHours }))),
        row(r.duration, (p) => minutesLabel(p.maxDurationSec, t)),
        row(r.bitrate, (p) => `${p.maxBitrate} kbps`),
        row(r.formats, (p) => p.formats.map((x) => x.toUpperCase()).join(", ")),
        row(r.playlist, (p) => fmt(v.songs, { n: p.playlistMax })),
        row(r.parallel, (p) => String(p.parallel)),
        row(r.fileTtl, (p) => fmt(v.hours, { n: p.fileTtlHours })),
        row(r.history, (p) => fmt(v.entries, { n: p.historyMax })),
        row(r.compress, (p) => (p.smartCompress === "off" ? false : p.smartCompress === "max" ? v.max : v.standard)),
        row(r.priority, (p) => p.priority),
      ],
    },
    {
      title: c.groups.effects,
      rows: [
        row(r.speed, (p) => `${p.ranges.speed[0]}–${p.ranges.speed[1]}×`),
        row(r.pitch, (p) => `±${p.ranges.pitch} st`),
        row(r.volume, (p) => `±${p.ranges.volume} dB`),
        row(r.fade, (p) => fmt(v.sec, { n: p.ranges.fade })),
        row(r.eq, (p) => p.effects.includes("eq")),
        row(r.reverb, (p) => (p.effects.includes("reverb") ? fmt(v.upTo, { n: p.ranges.reverb }) : false)),
        row(r.spatial8d, (p) => p.effects.includes("spatial8d")),
        row(r.master, (p) => p.effects.includes("master")),
      ],
    },
    {
      title: c.groups.roblox,
      rows: [
        row(r.library, (p) => (p.library === "off" ? false : p.library === "full" ? v.full : v.basic)),
        row(r.bulk, (p) => (p.bulkRoblox == null ? v.unlimited : p.bulkRoblox > 0 ? fmt(v.songs, { n: p.bulkRoblox }) : false)),
        row(r.batchImport, (p) => (p.batchImport > 0 ? fmt(v.perFile, { n: p.batchImport }) : false)),
        row(r.albumSplit, (p) => p.albumSplit),
      ],
    },
    {
      title: c.groups.image,
      rows: [
        row(r.imageMax, (p) => px(p.imageMaxSide)),
        row(r.upscale, (p) => p.upscaleScales.map((x) => `${x}×`).join(" / ")),
        row(r.imageBg, (p) => p.imageBg === "full"),
        row(r.imageAi, (p) => p.imageAi === "pro"),
        row(r.skybox, (p) => (p.skyboxMaxFace >= 4096 ? "4K" : "2K")),
      ],
    },
  ];
}
