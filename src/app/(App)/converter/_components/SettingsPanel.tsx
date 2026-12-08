"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import {
  FloppyDisk,
  Lock,
  NavArrowDown,
  Refresh,
  Sparks,
  WarningTriangle,
} from "iconoir-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  applyCustomPreset,
  applyPreset,
  deletePreset,
  MAX_CUSTOM_PRESETS,
  resetOptions,
  savePreset,
  fitToPlan,
  setAutoUpload,
  setOptions,
  setTrimAsk,
} from "@/store/slices/converterSlice";
import { updateRoblox } from "@/store/slices/robloxSlice";
import { useMeQuery, usePresetStatsQuery } from "@/store/api/baseApi";
import {
  DEFAULT_OPTIONS,
  LIMITS,
  PRESETS,
  ROBLOX_FORMATS,
  type AudioOptions,
  type PresetId,
} from "@/lib/schemas/convert.schema";
import { approvalChance, classifyPreset } from "@/lib/schemas/presetStats";
import {
  PLANS,
  cheapestPlan,
  clampOptions,
  fitsPlan,
  type EffectId,
  type PlanId,
} from "@/lib/schemas/plans";
import { usePlans } from "@/hooks/usePlans";
import { summarize } from "@/lib/audioSummary";
import { robloxPlayback } from "@/lib/robloxPlayback";
import { cn, formatBytes, formatDuration, parseTime } from "@/lib/utils";
import { useT } from "@/hooks/useT";
import { useToast } from "@/hooks/useToast";
import { useHydrated } from "@/hooks/useHydrated";
import CardBox from "@/components/shared/CardBox";
import { Accent } from "./SourceCard";
import { AccountPicker } from "@/components/shared/RobloxAccounts";
import Segmented from "@/components/ui/Segmented";
import Slider from "@/components/ui/Slider";
import Switch from "@/components/ui/Switch";
import Field, { Input, Select } from "@/components/ui/Field";
import Button from "@/components/ui/Button";
import {
  BITRATE_OPTIONS,
  FORMAT_OPTIONS,
  PRESET_ORDER,
  SPEED_QUICK,
} from "../_constants/converter.constants";
import {
  dbLabel,
  estimateBytes,
  secLabel,
  semiLabel,
  speedLabel,
} from "../_utils/helpers";
import PresetNoteDialog from "./PresetNoteDialog";
import { chanceLevel } from "./RobloxChance";
import { PRESET_ILL, PresetCard, PresetList, PresetRow } from "./PresetPicker";

// Preset selalu tampil sebagai kartu; tab hanya untuk pengaturan teknis di laci "Atur sendiri"
type Tab = "output" | "tempo" | "effects" | "trim";
const TABS: Tab[] = ["output", "tempo", "effects", "trim"];
const ROBLOX_OPTIMAL: Partial<AudioOptions> = {
  format: "mp3",
  bitrate: 192,
  sampleRate: 44100,
  compress: true,
};

/** Input waktu m:ss yang baru diterapkan saat blur / Enter (di-remount via key saat nilai luar berubah) */
function TimeInput({
  label,
  value,
  onCommit,
}: {
  label: string;
  value: number | null;
  onCommit: (v: number | null) => void;
}) {
  const [text, setText] = useState(value == null ? "" : formatDuration(value));
  const [err, setErr] = useState(false);
  const commit = () => {
    const v = parseTime(text);
    if (v != null && Number.isNaN(v)) return setErr(true);
    setErr(false);
    onCommit(v);
  };
  return (
    <Field label={label}>
      {({ id }) => (
        <Input
          id={id}
          inputMode="numeric"
          placeholder="0:00"
          value={text}
          aria-invalid={err}
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && commit()}
          className="font-mono"
        />
      )}
    </Field>
  );
}

/** Catatan fitur terkunci: gembok + "Tersedia di plan X" + tautan upgrade */
function LockNote({ text, cta }: { text: string; cta: string }) {
  return (
    <p className="flex items-center gap-2 rounded-xs bg-raised px-3 py-2 text-[12.5px] text-fg-2">
      <Lock
        width={14}
        height={14}
        aria-hidden="true"
        className="shrink-0 text-fg-3"
      />
      <span className="min-w-0 flex-1">{text}</span>
      <Link
        href="/pricing"
        className="caps shrink-0 text-[10px] text-fg underline decoration-line-2 underline-offset-4 hover:decoration-fg"
      >
        {cta}
      </Link>
    </p>
  );
}

function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      {title && <p className="caps text-[10.5px] text-fg-3">{title}</p>}
      {children}
    </div>
  );
}

export default function SettingsPanel() {
  const dispatch = useAppDispatch();
  const toast = useToast();
  const converter = useAppSelector((s) => s.converter);
  const roblox = useAppSelector((s) => s.roblox);
  const { data: me, isLoading: meLoading } = useMeQuery();
  // Selama hydration pakai nilai default (sama dengan HTML server); preferensi tersimpan & sesi dipakai setelahnya
  const hydrated = useHydrated();
  const o = hydrated ? converter.options : DEFAULT_OPTIONS;
  const preset = hydrated ? converter.preset : "normal";
  const customPresets = hydrated ? converter.customPresets : [];
  const autoUpload = hydrated && converter.autoUpload;
  const autoPermission = converter.autoPermission;
  const robloxMode = hydrated ? converter.robloxMode : "asIs";
  const trimAsk = !hydrated || converter.trimAsk;
  // Mode "balik ke asli" hanya berarti bila kecepatan diubah
  const restoreMode = robloxMode === "restore" && o.speed !== 1;
  const { t, f } = useT();
  const c = t.converter;
  const p = c.panel;
  const [tab, setTab] = useState<Tab>("output");
  const [open, setOpen] = useState(false);
  const [presetName, setPresetName] = useState("");
  // Pop-up catatan: dibuka saat preset dipilih / chip Roblox diklik — berisi setelan + cara pakai di game
  const [noteOpen, setNoteOpen] = useState(false);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const set = (patch: Partial<AudioOptions>) => dispatch(setOptions(patch));

  // Batas plan (guest = free). Selama hydration selalu free → sama dengan HTML server
  const planId: PlanId = (hydrated && me?.plan?.id) || "free";
  const limits = usePlans().plans[planId];
  const planName = (id: PlanId) => t.plan.names[id];
  const hasFx = (e: EffectId) => limits.effects.includes(e);
  const fxPlan = (e: EffectId) =>
    planName(cheapestPlan((pl) => pl.effects.includes(e)));
  const lockedText = (id: PlanId) => f(t.plan.locked, { plan: planName(id) });
  /** Preset di luar plan (efek / rentang speed-pitch) → label plan termurah yang bisa memakainya utuh */
  const presetLock = (opts: Partial<AudioOptions>) =>
    fitsPlan(opts, limits)
      ? undefined
      : planName(cheapestPlan((pl) => fitsPlan(opts, pl)));
  // Preset Master khusus admin → disembunyikan (bukan dikunci) dari plan lain
  const presetIds = PRESET_ORDER.filter(
    (id) => id !== "master" || hasFx("master"),
  );

  // Rentang efek dasar bertingkat; catatan menunjuk plan berikutnya yang rentangnya lebih lebar
  const R = limits.ranges;
  const wider = (pick: (r: typeof R) => number) => {
    const next = PLANS[cheapestPlan((pl) => pick(pl.ranges) > pick(R))];
    return pick(next.ranges) > pick(R) ? next : null;
  };
  const tempoUp = wider((r) => r.speed[1] - r.speed[0] + r.pitch);
  const levelUp = wider((r) => r.volume + r.fade);
  const eqUp = wider((r) => r.bass[1] + r.treble[1] + r.reverb);
  const fx = t.pricing.features;
  const lockedFormats = FORMAT_OPTIONS.filter(
    (fo) => !limits.formats.includes(fo.value),
  );

  // Preferensi tersimpan di luar plan (preset terkunci, setelah plan habis, dll) → turunkan ke batas plan.
  // Jalan begitu request sesi selesai — termasuk saat gagal (dianggap free), supaya tidak ada celah.
  const activePresetLocked =
    !preset.startsWith("u:") &&
    preset in PRESETS &&
    presetLock(PRESETS[preset as keyof typeof PRESETS]) != null;
  useEffect(() => {
    if (!hydrated || meLoading) return;
    if (activePresetLocked) {
      dispatch(applyPreset("normal"));
      return;
    }
    const next = clampOptions(o, limits);
    if (JSON.stringify(next) !== JSON.stringify(o)) dispatch(fitToPlan(next));
  }, [hydrated, meLoading, activePresetLocked, o, limits, dispatch]);

  const lossless = o.format === "wav" || o.format === "flac";
  const canAuto =
    hydrated && Boolean(me?.user && roblox.apiKey && roblox.creatorId);
  const isDefault = JSON.stringify(o) === JSON.stringify(DEFAULT_OPTIONS);
  const robloxOk = (ROBLOX_FORMATS as readonly string[]).includes(o.format);
  const chips = summarize(o, t);
  const pb = robloxPlayback(o);
  const presetLabel = preset.startsWith("u:")
    ? customPresets.find((cp) => `u:${cp.id}` === preset)?.name
    : preset === "custom"
      ? c.modified
      : c.presetNames[preset as keyof typeof c.presetNames];

  // Peluang lolos Roblox: prior heuristik + rasio Approved nyata dari semua user (agregat BE, cache 15 mnt)
  const { data: stats } = usePresetStatsQuery(undefined, { skip: !hydrated });
  const cc = c.chance;
  const chanceOf = (opts: Partial<AudioOptions>) => {
    const k = classifyPreset(opts);
    return approvalChance(opts, k === "custom" ? undefined : stats?.presets[k]);
  };
  const presetChance = Object.fromEntries(
    presetIds.map((id) => [id, chanceOf(PRESETS[id]).pct]),
  ) as Record<PresetId, number>;
  const current = chanceOf(o);
  // Terpopuler: preset terlihat dengan pemakaian terbanyak (butuh sampel minimal supaya tidak menyesatkan)
  const popularId =
    stats && stats.total >= 10
      ? presetIds.reduce<PresetId | null>(
          (best, id) =>
            (stats.presets[id]?.uses ?? 0) >
            (best ? (stats.presets[best]?.uses ?? 0) : 0)
              ? id
              : best,
          null,
        )
      : null;
  // Sorotan: terpopuler; data belum cukup → Roblox Bypass (disarankan) bila terlihat, kalau tidak preset pertama
  const featuredId: PresetId =
    popularId ??
    (presetIds.includes("robloxBypass") ? "robloxBypass" : presetIds[0]);
  const popularShare =
    popularId && stats
      ? Math.round(((stats.presets[popularId]?.uses ?? 0) / stats.total) * 100)
      : 0;
  // Saran: preset terbuka dengan peluang tertinggi, hanya bila jelas lebih baik dari setelan sekarang
  const better = presetIds
    .filter((id) => id !== preset && !presetLock(PRESETS[id]))
    .reduce<PresetId | null>(
      (b, id) => (!b || presetChance[id] > presetChance[b] ? id : b),
      null,
    );
  const suggestion =
    better && current.pct < 70 && presetChance[better] >= current.pct + 10
      ? {
          label: f(cc.better, { name: c.presetNames[better] }),
          hint: f(cc.betterHint, { n: presetChance[better] }),
          onClick: () => dispatch(applyPreset(better)),
        }
      : undefined;

  const pick = (id: PresetId) => {
    dispatch(applyPreset(id));
    setNoteOpen(true);
  };

  const onTabKey = (e: KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const i =
      (TABS.indexOf(tab) + (e.key === "ArrowRight" ? 1 : -1) + TABS.length) %
      TABS.length;
    setTab(TABS[i]);
    tabRefs.current[i]?.focus();
  };

  const save = () => {
    const name = presetName.trim();
    if (!name) return;
    dispatch(savePreset(name));
    setPresetName("");
    toast(f(c.presetSaved, { name }), "ok");
  };

  const fxText = chips.length ? ` · ${chips.join(" · ")}` : "";
  const formatText = `${o.format.toUpperCase()} ${lossless ? `${o.sampleRate / 1000} kHz` : `${o.bitrate} kbps`}${o.mono ? " · Mono" : ""}`;
  // Setelan di luar preset bawaan (diubah / preset saya) → kartu tidak menunjukkan angkanya, jadi tampil di ringkasan
  const offCard = !(preset in PRESETS);
  const tone = { high: "text-ok", mid: "text-warn", low: "text-err" }[
    chanceLevel(current.pct)
  ];
  const cardIds = [featuredId, ...presetIds.filter((id) => id !== featuredId)];

  return (
    <section
      aria-labelledby="sound-title"
      className="rise [animation-delay:80ms]"
    >
      <h2
        id="sound-title"
        className="font-display text-[clamp(26px,3vw,36px)] font-medium leading-[1.15] tracking-[-0.035em] desk:text-[20px]"
      >
        <Accent text={c.flow.soundTitle} tone="ink" />
      </h2>
      <p className="mt-2 text-[14px] text-fg-2 desk:mt-1 desk:text-[12.5px]">
        {c.flow.soundSub}
      </p>

      {/* Kartu preset: HP = geser (snap), lebar = kisi dengan sorotan 2×2 */}
      <ul
        aria-label={p.presets}
        className="thin-scroll -mx-4 mt-5 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-3 pt-1 sm:mx-0 sm:grid sm:snap-none sm:grid-cols-4 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-7 desk:lg:grid-cols-4 desk:mt-3 desk:gap-3"
      >
        {cardIds.map((id) => (
          <PresetCard
            key={id}
            featured={id === featuredId}
            name={c.presetNames[id]}
            desc={c.presetDesc[id]}
            pct={presetChance[id]}
            active={preset === id}
            locked={presetLock(PRESETS[id])}
            onClick={() => pick(id)}
            passLabel={cc.passLabel}
            usingLabel={cc.using}
            ill={PRESET_ILL[id] ?? "preset-songbook"}
            note={
              id === featuredId
                ? `${popularId ? cc.popularTitle : cc.recommendedTitle} · ${popularId ? f(cc.share, { n: popularShare }) : cc.recommendedSub}`
                : undefined
            }
          />
        ))}
      </ul>

      {/* Ringkasan satu kalimat + cara pakai di game + laci pengaturan teknis */}
      <div className="mt-5 flex flex-col gap-3 border-t-[1.5px] border-fg/80 pt-4 md:flex-row md:items-center md:justify-between desk:mt-3 desk:pt-3">
        <div
          className="min-w-0 text-[14px] leading-relaxed text-fg-2 desk:text-[12.5px]"
          aria-live="polite"
        >
          <p>
            <span className="font-semibold text-fg">
              {presetLabel ?? c.modified}
            </span>
            {" — "}
            {f(c.flow.summary, {
              format: formatText,
              fx: fxText,
              size: formatBytes(estimateBytes(o, 240, limits.smartCompress)),
            })}
          </p>
          {offCard && (
            <p
              className={cn("mt-0.5", tone)}
              title={`${current.sample > 0 ? f(cc.basis, { n: current.sample, days: stats?.days ?? 60 }) : cc.prior}. ${cc.disclaimer}`}
            >
              {f(c.flow.chanceNow, { n: current.pct })}
              {suggestion && (
                <button
                  type="button"
                  onClick={suggestion.onClick}
                  className="ml-2 cursor-pointer font-semibold text-fg underline decoration-line-2 underline-offset-4 hover:decoration-fg"
                >
                  {suggestion.label} ({suggestion.hint})
                </button>
              )}
            </p>
          )}
          {!robloxOk && (
            <button
              type="button"
              onClick={() => set({ format: "mp3" })}
              className="mt-0.5 flex cursor-pointer items-center gap-1.5 text-warn"
              title={c.robloxFix}
            >
              <WarningTriangle width={15} height={15} aria-hidden="true" />{" "}
              {c.robloxFormatBad} ·{" "}
              <span className="underline underline-offset-2">
                {c.robloxFix}
              </span>
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* PlaybackSpeed Roblox selalu terlihat; klik → catatan cara pakai di game (target tur langkah 4) */}
          <button
            type="button"
            id="step-roblox"
            onClick={() => setNoteOpen(true)}
            title={c.note.open}
            className="state-layer inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-line-2 px-4 text-[13.5px] font-semibold text-fg transition-colors hover:border-fg desk:h-8 desk:rounded-[8px] desk:px-3 desk:text-[12.5px]"
          >
            {restoreMode
              ? f(c.rbx.chipSet, { n: pb.restoreSpeed })
              : c.rbx.chipNone}
          </button>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="advanced-panel"
            onClick={() => setOpen((v) => !v)}
            className={cn(
              "state-layer inline-flex h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-[13.5px] font-semibold transition-colors desk:h-8 desk:rounded-[8px] desk:px-3 desk:text-[12.5px]",
              open
                ? "bg-fg text-bg"
                : "bg-fg/[0.07] text-fg hover:bg-fg/[0.12]",
            )}
          >
            {c.flow.custom}
            <NavArrowDown
              width={16}
              height={16}
              aria-hidden="true"
              className={cn(
                "transition-transform duration-300",
                open && "rotate-180",
              )}
            />
          </button>
        </div>
      </div>

      {/* Laci "Atur sendiri": satu permukaan, tab teknis + preset buatan sendiri; dipasang hanya saat dibuka */}
      <div id="advanced-panel" hidden={!open}>
        {open && (
          <CardBox
            as="div"
            className="rise mt-4 grid overflow-hidden [animation-duration:.3s] lg:grid-cols-[minmax(0,1fr)_320px] desk:mt-3"
          >
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-3 px-5 pt-4 desk:px-4 desk:pt-3">
                <div
                  role="tablist"
                  aria-label={c.flow.custom}
                  onKeyDown={onTabKey}
                  className="thin-scroll flex gap-1 overflow-x-auto rounded-full bg-fg/[0.06] p-1 desk:rounded-[8px] desk:p-[2px]"
                >
                  {TABS.map((id, i) => (
                    <button
                      key={id}
                      ref={(el) => {
                        tabRefs.current[i] = el;
                      }}
                      id={`tab-${id}`}
                      type="button"
                      role="tab"
                      aria-selected={tab === id}
                      aria-controls={`panel-${id}`}
                      tabIndex={tab === id ? 0 : -1}
                      onClick={() => setTab(id)}
                      className={cn(
                        "state-layer h-10 shrink-0 cursor-pointer rounded-full px-3.5 text-[13px] font-semibold transition-colors duration-200 sm:px-4 desk:h-7 desk:rounded-[6px] desk:px-3 desk:text-[12px]",
                        tab === id
                          ? "bg-brand text-on-brand ring-[1.5px] ring-inset ring-fg"
                          : "text-fg-2 hover:text-fg",
                      )}
                    >
                      {c.tabs[id]}
                    </button>
                  ))}
                </div>
                <Button
                  variant="subtle"
                  size="sm"
                  disabled={isDefault}
                  onClick={() => dispatch(resetOptions())}
                  icon={<Refresh width={14} height={14} />}
                  title={p.resetAll}
                  className="-mr-3 max-sm:px-3"
                >
                  <span className="max-sm:sr-only">{p.resetAll}</span>
                </Button>
              </div>
              <div
                id={`panel-${tab}`}
                role="tabpanel"
                aria-labelledby={`tab-${tab}`}
                key={tab}
                className="fade-swap flex flex-col gap-6 p-5 desk:gap-4 desk:p-4"
              >
                {tab === "output" && (
                  <>
                    <Segmented
                      label={p.format}
                      value={o.format}
                      options={FORMAT_OPTIONS.map((fo) => ({
                        ...fo,
                        disabled: !limits.formats.includes(fo.value),
                      }))}
                      onChange={(format) => set({ format })}
                    />
                    {lockedFormats.length > 0 && (
                      <LockNote
                        text={`${lockedFormats.map((fo) => fo.label).join(", ")} — ${lockedText(cheapestPlan((pl) => lockedFormats.every((fo) => pl.formats.includes(fo.value))))}`}
                        cta={t.plan.upgrade}
                      />
                    )}
                    <div className="grid grid-cols-2 gap-3">
                      <Field label={p.bitrate}>
                        {({ id }) => (
                          <Select
                            id={id}
                            value={o.bitrate}
                            disabled={lossless}
                            onChange={(e) =>
                              set({
                                bitrate: Number(
                                  e.target.value,
                                ) as AudioOptions["bitrate"],
                              })
                            }
                            className="h-11"
                          >
                            {BITRATE_OPTIONS.map((b) => {
                              const locked = b.value > limits.maxBitrate;
                              return (
                                <option
                                  key={b.value}
                                  value={b.value}
                                  disabled={locked}
                                >
                                  {locked
                                    ? `${b.label} · ${planName(cheapestPlan((pl) => pl.maxBitrate >= b.value))}`
                                    : b.label}
                                </option>
                              );
                            })}
                          </Select>
                        )}
                      </Field>
                      <Field label={p.sampleRate}>
                        {({ id }) => (
                          <Select
                            id={id}
                            value={o.sampleRate}
                            onChange={(e) =>
                              set({
                                sampleRate: Number(
                                  e.target.value,
                                ) as AudioOptions["sampleRate"],
                              })
                            }
                            className="h-11"
                          >
                            <option value={44100}>44.1 kHz</option>
                            <option value={48000}>48 kHz</option>
                          </Select>
                        )}
                      </Field>
                    </div>
                    <Switch
                      label={
                        limits.smartCompress !== "off"
                          ? p.compress
                          : `${p.compress} · ${planName(cheapestPlan((pl) => pl.smartCompress !== "off"))}`
                      }
                      hint={
                        limits.smartCompress === "max"
                          ? fx.compressMax
                          : limits.smartCompress === "standard"
                            ? fx.compressStandard
                            : p.compressHint
                      }
                      checked={o.compress}
                      disabled={limits.smartCompress === "off"}
                      onChange={(compress) => set({ compress })}
                    />
                    <Switch
                      label={p.mono}
                      hint={p.monoHint}
                      checked={o.mono}
                      onChange={(mono) => set({ mono })}
                    />
                    <button
                      type="button"
                      onClick={() => set(ROBLOX_OPTIMAL)}
                      className="state-layer flex cursor-pointer items-start gap-3 rounded-s border border-dashed border-line-2 p-3 text-left transition-colors hover:border-fg-3"
                    >
                      <Sparks
                        width={18}
                        height={18}
                        aria-hidden="true"
                        className="mt-0.5 shrink-0 text-fg"
                      />
                      <span>
                        <span className="block text-[13.5px] font-semibold text-fg">
                          {c.optimizeRoblox}
                        </span>
                        <span className="mt-0.5 block text-[12.5px] leading-snug text-fg-3">
                          {c.optimizeRobloxHint}
                        </span>
                      </span>
                    </button>
                    <div className="border-t border-line/60 pt-5">
                      <Switch
                        label={p.autoUpload}
                        hint={canAuto ? undefined : p.autoUploadHint}
                        checked={autoUpload && canAuto}
                        disabled={!canAuto}
                        onChange={(enabled) =>
                          dispatch(setAutoUpload({ enabled }))
                        }
                      />
                      {canAuto && autoUpload && (
                        <div className="mt-4 flex flex-col gap-3">
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-[12.5px] text-fg-3">
                              {t.settings.usingAccount}
                            </span>
                            <AccountPicker />
                          </div>
                          <Segmented
                            size="sm"
                            label={t.upload.permission}
                            value={autoPermission}
                            options={[
                              { value: "none", label: t.upload.permNone },
                              { value: "place", label: t.upload.permPlace },
                              { value: "public", label: t.upload.permPublic },
                            ]}
                            onChange={(permission) =>
                              dispatch(setAutoUpload({ permission }))
                            }
                          />
                          {autoPermission === "place" && (
                            <Input
                              aria-label={t.upload.placeId}
                              placeholder={t.upload.placeId}
                              inputMode="numeric"
                              value={roblox.placeId}
                              onChange={(e) =>
                                dispatch(
                                  updateRoblox({
                                    placeId: e.target.value.replace(/\D/g, ""),
                                  }),
                                )
                              }
                              className="h-10 font-mono text-[14px]"
                            />
                          )}
                        </div>
                      )}
                      {!canAuto && (
                        <Link
                          href="/settings"
                          className="mt-2 inline-block text-[13px] font-semibold text-fg underline decoration-line-2 underline-offset-4 hover:decoration-fg"
                        >
                          {p.setupKey}
                        </Link>
                      )}
                    </div>
                  </>
                )}

                {tab === "tempo" && (
                  <>
                    <Group>
                      <Slider
                        label={p.speed}
                        min={R.speed[0]}
                        max={R.speed[1]}
                        step={LIMITS.speed.step}
                        value={o.speed}
                        defaultValue={1}
                        format={speedLabel}
                        onChange={(speed) => set({ speed })}
                      />
                      <div className="-mt-1 grid grid-cols-5 gap-1.5">
                        {SPEED_QUICK.map((s) => {
                          const on = Math.abs(o.speed - s) < 1e-6;
                          const out = s < R.speed[0] || s > R.speed[1];
                          return (
                            <button
                              key={s}
                              type="button"
                              aria-pressed={on}
                              disabled={out}
                              title={
                                out
                                  ? lockedText(
                                      cheapestPlan(
                                        (pl) =>
                                          s >= pl.ranges.speed[0] &&
                                          s <= pl.ranges.speed[1],
                                      ),
                                    )
                                  : undefined
                              }
                              onClick={() => set({ speed: s })}
                              className={cn(
                                "state-layer h-9 cursor-pointer rounded-xs border font-mono text-[12px] transition-colors active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-35 disabled:active:scale-100",
                                on
                                  ? "btn-plate border-transparent bg-accent text-on-accent"
                                  : "border-line text-fg-2 hover:border-line-2 hover:text-fg",
                              )}
                            >
                              {s}×
                            </button>
                          );
                        })}
                      </div>
                    </Group>
                    {/* Balik ke asli: nada wajib ikut tempo (resample murni) supaya PlaybackSpeed membalik persis → switch disembunyikan */}
                    {restoreMode ? (
                      <p className="-mt-2 rounded-xs bg-raised px-3 py-2 text-[12.5px] leading-snug text-fg-2">
                        {c.preservePitchRestore}
                      </p>
                    ) : (
                      <Switch
                        label={p.preservePitch}
                        hint={p.preservePitchHint}
                        checked={o.preservePitch}
                        onChange={(preservePitch) => set({ preservePitch })}
                      />
                    )}
                    <Slider
                      label={p.pitch}
                      min={-R.pitch}
                      max={R.pitch}
                      step={LIMITS.pitch.step}
                      value={o.pitch}
                      defaultValue={0}
                      format={semiLabel}
                      onChange={(pitch) => set({ pitch })}
                    />
                    {tempoUp && (
                      <LockNote
                        text={`${f(fx.effectsBase, { min: tempoUp.ranges.speed[0], max: tempoUp.ranges.speed[1], pitch: tempoUp.ranges.pitch })} — ${planName(tempoUp.id)}`}
                        cta={t.plan.upgrade}
                      />
                    )}
                  </>
                )}

                {tab === "effects" && (
                  <>
                    {/* Mode Master — hanya plan dengan efek "master" (Ultimate & admin); plan lain tidak melihatnya sama sekali */}
                    {hasFx("master") && (
                      <Switch
                        label={`${p.master} · ${p.adminOnly}`}
                        hint={p.masterHint}
                        checked={o.master}
                        onChange={(master) => set({ master })}
                      />
                    )}
                    {/* Efek dasar (semua plan) */}
                    <Slider
                      label={p.volume}
                      min={-R.volume}
                      max={R.volume}
                      step={LIMITS.volume.step}
                      value={o.volume}
                      defaultValue={0}
                      format={dbLabel}
                      onChange={(volume) => set({ volume })}
                    />
                    {/* Mode Master sudah mengatur loudness sendiri */}
                    <Switch
                      label={p.normalize}
                      hint={p.normalizeHint}
                      checked={o.normalize || o.master}
                      disabled={o.master}
                      onChange={(normalize) => set({ normalize })}
                    />

                    {/* Efek bertingkat: EQ & reverb (Pro), 8D (Studio) */}
                    <Group title={t.pricing.features.eq}>
                      {!hasFx("eq") && (
                        <LockNote
                          text={lockedText(
                            cheapestPlan((pl) => pl.effects.includes("eq")),
                          )}
                          cta={t.plan.upgrade}
                        />
                      )}
                      {/* Terkunci → tampil rentang penuh (nonaktif); terbuka → rentang sesuai plan */}
                      <Slider
                        label={p.bass}
                        min={hasFx("eq") ? R.bass[0] : LIMITS.bass.min}
                        max={hasFx("eq") ? R.bass[1] : LIMITS.bass.max}
                        step={LIMITS.bass.step}
                        value={o.bass}
                        defaultValue={0}
                        format={dbLabel}
                        disabled={!hasFx("eq")}
                        onChange={(bass) => set({ bass })}
                      />
                      <Slider
                        label={p.treble}
                        min={hasFx("eq") ? R.treble[0] : LIMITS.treble.min}
                        max={hasFx("eq") ? R.treble[1] : LIMITS.treble.max}
                        step={LIMITS.treble.step}
                        value={o.treble}
                        defaultValue={0}
                        format={dbLabel}
                        disabled={!hasFx("eq")}
                        onChange={(treble) => set({ treble })}
                      />
                      {hasFx("eq") && eqUp && (
                        <LockNote
                          text={`${f(fx.eqRange, { b0: eqUp.ranges.bass[0], b1: eqUp.ranges.bass[1], t0: eqUp.ranges.treble[0], t1: eqUp.ranges.treble[1] })} · ${f(fx.reverbRange, { n: eqUp.ranges.reverb })} — ${planName(eqUp.id)}`}
                          cta={t.plan.upgrade}
                        />
                      )}
                    </Group>
                    <Slider
                      label={
                        hasFx("reverb")
                          ? p.reverb
                          : `${p.reverb} · ${fxPlan("reverb")}`
                      }
                      min={0}
                      max={hasFx("reverb") ? R.reverb : LIMITS.reverb.max}
                      step={LIMITS.reverb.step}
                      value={o.reverb}
                      defaultValue={0}
                      format={(v) => `${v}%`}
                      disabled={!hasFx("reverb")}
                      onChange={(reverb) => set({ reverb })}
                    />
                    <Switch
                      label={
                        hasFx("spatial8d")
                          ? p.spatial8d
                          : `${p.spatial8d} · ${fxPlan("spatial8d")}`
                      }
                      checked={o.spatial8d}
                      disabled={!hasFx("spatial8d")}
                      onChange={(spatial8d) => set({ spatial8d })}
                    />
                    {/* Pro: EQ & reverb terbuka, tinggal 8D yang terkunci */}
                    {hasFx("eq") && !hasFx("spatial8d") && (
                      <LockNote
                        text={lockedText(
                          cheapestPlan((pl) =>
                            pl.effects.includes("spatial8d"),
                          ),
                        )}
                        cta={t.plan.upgrade}
                      />
                    )}
                  </>
                )}

                {tab === "trim" && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <TimeInput
                        key={`s${o.trimStart}`}
                        label={p.trimStart}
                        value={o.trimStart}
                        onCommit={(trimStart) => set({ trimStart })}
                      />
                      <TimeInput
                        key={`e${o.trimEnd}`}
                        label={p.trimEnd}
                        value={o.trimEnd}
                        onCommit={(trimEnd) => set({ trimEnd })}
                      />
                    </div>
                    <p className="-mt-3 text-[12.5px] leading-relaxed text-fg-3">
                      {p.trimHint}
                    </p>
                    <Slider
                      label={p.fadeIn}
                      min={0}
                      max={R.fade}
                      step={LIMITS.fade.step}
                      value={o.fadeIn}
                      defaultValue={0}
                      format={secLabel}
                      onChange={(fadeIn) => set({ fadeIn })}
                    />
                    <Slider
                      label={p.fadeOut}
                      min={0}
                      max={R.fade}
                      step={LIMITS.fade.step}
                      value={o.fadeOut}
                      defaultValue={0}
                      format={secLabel}
                      onChange={(fadeOut) => set({ fadeOut })}
                    />
                    {levelUp && (
                      <LockNote
                        text={`${f(fx.effectsLevel, { volume: levelUp.ranges.volume, fade: levelUp.ranges.fade })} — ${planName(levelUp.id)}`}
                        cta={t.plan.upgrade}
                      />
                    )}
                    <Switch
                      label={t.trimmer.askSetting}
                      hint={t.trimmer.askSettingHint}
                      checked={trimAsk}
                      onChange={(v) => dispatch(setTrimAsk(v))}
                    />
                  </>
                )}
              </div>
            </div>

            {/* Preset saya: kolom kanan di layar lebar, di bawah di HP */}
            <div className="flex flex-col gap-3 border-t border-line/70 p-5 lg:border-l lg:border-t-0 desk:p-4">
              <p className="text-[14px] font-semibold text-fg">{c.myPresets}</p>
              {customPresets.length > 0 ? (
                <PresetList label={c.myPresets}>
                  {customPresets.map((cp) => (
                    <PresetRow
                      key={cp.id}
                      name={cp.name}
                      desc={
                        summarize(cp.options, t).join(" · ") ||
                        `${cp.options.format.toUpperCase()} · ${p.summaryNone}`
                      }
                      active={preset === `u:${cp.id}`}
                      pct={chanceOf(cp.options).pct}
                      passLabel={cc.passLabel}
                      onClick={() => {
                        dispatch(applyCustomPreset(cp.id));
                        setNoteOpen(true);
                      }}
                      onDelete={() => dispatch(deletePreset(cp.id))}
                      deleteLabel={f(c.deletePreset, { name: cp.name })}
                    />
                  ))}
                </PresetList>
              ) : (
                <p className="text-[13px] leading-relaxed text-fg-3">
                  {c.noCustom}
                </p>
              )}
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  save();
                }}
              >
                <Input
                  aria-label={c.presetName}
                  placeholder={c.presetName}
                  maxLength={24}
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  disabled={
                    customPresets.length >= MAX_CUSTOM_PRESETS &&
                    !customPresets.some(
                      (cp) =>
                        cp.name.toLowerCase() ===
                        presetName.trim().toLowerCase(),
                    )
                  }
                  className="h-11 text-[14px] desk:h-8"
                />
                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  disabled={!presetName.trim()}
                  icon={<FloppyDisk width={16} height={16} />}
                  className="h-11 shrink-0 desk:h-8"
                >
                  {c.savePreset}
                </Button>
              </form>
            </div>
          </CardBox>
        )}
      </div>
      <PresetNoteDialog
        open={noteOpen}
        onClose={() => setNoteOpen(false)}
        name={presetLabel ?? c.modified}
        options={o}
        mode={robloxMode}
      />
    </section>
  );
}
