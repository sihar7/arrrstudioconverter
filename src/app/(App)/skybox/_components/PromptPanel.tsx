"use client";

import { useRef, useState } from "react";
import { ArrowRight, Check, Copy, Sparks } from "iconoir-react";
import { cn } from "@/lib/utils";
import { useT } from "@/hooks/useT";
import { useToast } from "@/hooks/useToast";
import Button from "@/components/ui/Button";
import Field, { inputClass } from "@/components/ui/Field";
import Segmented from "@/components/ui/Segmented";
import { ActionBar, Drawer, DrawerGroup, Status, ToolTop } from "@/components/imagetools/Studio";
import { useMeQuery } from "@/store/api/baseApi";
import { usePlans } from "@/hooks/usePlans";
import { PLACEHOLDER, PRESET_CATS, PROMPT_PRESETS, PROMPT_SOFT_LIMIT, ULTRA_KEYS, buildPrompt, buildScene, type PresetCat, type PromptFields, type PromptPreset, type PromptStyle } from "../_lib/prompts";
import { PRO_PRESETS } from "../_lib/promptsPro";
import { aiCompose, failureOf, localCompose } from "../_lib/aiPrompt";

const STYLES: PromptStyle[] = ["realistic", "anime", "stylized", "painterly"];

/** Langit mini dari tiga warna preset (zenith → horizon → bawah) + garis horizon tipis */
const skyBg = (p: PromptPreset) => ({
  background: `linear-gradient(180deg, ${p.swatch[0]} 0%, ${p.swatch[1]} 58%, ${p.swatch[2]} 100%)`,
});

function SkyTile({ p, big, active, onPick }: { p: PromptPreset; big?: boolean; active: boolean; onPick: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onPick}
      className={cn("group flex min-w-0 shrink-0 snap-start cursor-pointer flex-col gap-2 text-left outline-none sm:w-auto", big ? "w-[220px] sm:col-span-2 sm:row-span-2" : "w-[140px]")}
    >
      <span
        className={cn(
          "relative block w-full overflow-hidden rounded-[12px] ring-1 ring-inset ring-black/10 transition-[translate,box-shadow] duration-200 ease-[var(--ease)] group-hover:-translate-y-0.5 group-focus-visible:ring-2 group-focus-visible:ring-accent desk:rounded-[8px]",
          big ? "aspect-[4/3] flex-1" : "aspect-[4/3]",
          active && "shadow-[0_0_0_2.5px_var(--bg),0_0_0_4.5px_var(--fg)]",
        )}
        style={skyBg(p)}
      >
        <span aria-hidden="true" className="absolute inset-x-0 top-[58%] h-px bg-white/30" />
        {active && (
          <span aria-hidden="true" className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-brand text-on-brand ring-[1.5px] ring-[#1f1f1f]">
            <Check width={14} height={14} strokeWidth={2.4} />
          </span>
        )}
        {big && (
          <span className="absolute bottom-3 left-3 rounded-full bg-surface px-3 py-1 text-[14px] font-semibold text-fg desk:text-[12.5px]">{p.label}</span>
        )}
      </span>
      {!big && <span className={cn("truncate text-[13.5px] font-medium desk:text-[12px]", active ? "text-fg" : "text-fg-2 group-hover:text-fg")}>{p.label}</span>}
    </button>
  );
}

/**
 * Buat prompt AI: ide → AI (utama) · galeri suasana berhierarki (satu sorotan besar per kelompok) ·
 * deskripsi + gaya · prompt jadi di lembar tinta · semua kolom lain di laci "Atur sendiri" · bar salin menempel.
 */
export default function PromptPanel({ onBack }: { onBack: () => void }) {
  const { t, f } = useT();
  const s = t.skybox;
  const [presetId, setPresetId] = useState(PROMPT_PRESETS[1].id);
  const [fields, setFields] = useState<PromptFields>(PROMPT_PRESETS[1]);
  const [style, setStyle] = useState<PromptStyle>("realistic");
  const [cat, setCat] = useState<PresetCat | "all">("all");
  const [idea, setIdea] = useState("");
  const [busy, setBusy] = useState(false);
  const aiCtrl = useRef<AbortController | null>(null);
  const toast = useToast();
  // Admin (imageAi "pro"): pustaka preset detail + mode Ultra detail (kolom cahaya, atmosfer, palet, detail)
  const { data: me } = useMeQuery();
  const pro = usePlans().plans[me?.plan?.id ?? "free"].imageAi === "pro";
  const [ultra, setUltra] = useState(true);
  const useUltra = pro && ultra;
  const presets = pro ? [...PROMPT_PRESETS, ...PRO_PRESETS] : PROMPT_PRESETS;
  const groups = PRESET_CATS.filter((k) => cat === "all" || k === cat).map((k) => ({ k, items: presets.filter((p) => p.cat === k) }));
  const [copied, setCopied] = useState(false);
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast(s.promptCopied, "ok");
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* izin clipboard ditolak — teks tetap bisa diseleksi manual */
    }
  };

  const compose = async (text = idea) => {
    const q = text.trim();
    if (!q || busy) return;
    setIdea(q);
    setBusy(true);
    aiCtrl.current?.abort();
    const ctrl = new AbortController();
    aiCtrl.current = ctrl;
    try {
      setFields(await aiCompose(q, style, ctrl.signal, useUltra));
      toast(s.aiDone, "ok");
    } catch (e) {
      if (ctrl.signal.aborted && aiCtrl.current !== ctrl) return;
      setFields(localCompose(q));
      toast(failureOf(e) === "off" ? s.aiOff : s.aiFallback, "info");
    } finally {
      if (aiCtrl.current === ctrl) setBusy(false);
    }
    setPresetId("");
  };

  const pick = (id: string) => {
    const p = presets.find((x) => x.id === id)!;
    setPresetId(id);
    setFields({
      scene: p.scene === PLACEHOLDER ? "" : p.scene,
      subject: p.subject,
      top: p.top,
      bottom: p.bottom,
      avoid: p.avoid,
      light: p.light ?? "",
      atmosphere: p.atmosphere ?? "",
      palette: p.palette ?? "",
      details: p.details ?? "",
    });
  };
  const set = (k: keyof PromptFields) => (v: string) => {
    setFields((x) => ({ ...x, [k]: v }));
  };

  const prompt = buildPrompt(fields, style, useUltra);
  const scene = buildScene(fields, style);
  const missing = !fields.scene.trim();
  const long = prompt.length > PROMPT_SOFT_LIMIT;

  const input = (k: keyof PromptFields, label: string, placeholder?: string, max = 160) => (
    <Field label={label}>
      {({ id }) => <input id={id} className={inputClass} value={fields[k] ?? ""} placeholder={placeholder} maxLength={max} onChange={(e) => set(k)(e.target.value)} />}
    </Field>
  );
  const ultraLabel: Record<(typeof ULTRA_KEYS)[number], string> = { light: s.promptLight, atmosphere: s.promptAtmosphere, palette: s.promptPalette, details: s.promptDetails };

  return (
    <div className="flex flex-col">
      <ToolTop back={{ label: s.backConvert, onClick: onBack }} title={s.promptTitle} meta={s.promptTitleSub} />

      {/* 1 · Ide → AI: kolom besar ala hero landing */}
      <section className="rise rounded-[22px] bg-hero px-5 py-7 text-hero-fg sm:px-10 sm:py-10 desk:rounded-[14px] desk:px-6 desk:py-6">
        <h2 className="flex items-center gap-2.5 font-display text-[24px] font-medium tracking-[-0.03em] sm:text-[30px] desk:text-[19px]">
          <Sparks width={24} height={24} aria-hidden="true" /> {s.aiTitle}
        </h2>
        <p className="mt-2 max-w-[52ch] text-[15px] leading-relaxed text-hero-fg-2 desk:text-[13px]">{s.aiSub}</p>
        <form
          className="mt-6 flex max-w-[680px] items-center gap-1.5 rounded-full border-[1.5px] border-hero-fg p-1 pl-5 transition-shadow focus-within:shadow-[0_0_0_4px_color-mix(in_oklab,var(--hero-fg)_18%,transparent)] light:bg-[color-mix(in_oklab,var(--hero-bg)_70%,#fff)] desk:mt-4"
          onSubmit={(e) => {
            e.preventDefault();
            void compose();
          }}
        >
          <input
            className="h-11 min-w-0 flex-1 bg-transparent text-[15px] text-hero-fg placeholder:text-hero-fg-2/80 focus:outline-none"
            value={idea}
            maxLength={300}
            placeholder={s.aiPh}
            aria-label={s.aiTitle}
            onChange={(e) => setIdea(e.target.value)}
          />
          <button
            type="submit"
            disabled={!idea.trim() || busy}
            className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-hero-fg px-5 text-[14.5px] font-semibold text-hero transition-[translate,opacity] duration-150 hover:opacity-90 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className="max-sm:hidden">{busy ? s.aiBusy : s.aiGo}</span>
            <Sparks width={16} height={16} aria-hidden="true" className={cn("sm:hidden", busy && "animate-pulse")} />
          </button>
        </form>
        <p className="mt-4 text-[14px] leading-[2] text-hero-fg-2 desk:text-[12.5px]">
          {s.promptTry}{" "}
          {s.aiIdeas.map((x, i) => (
            <span key={x}>
              <button type="button" disabled={busy} onClick={() => void compose(x)} className="link-line cursor-pointer font-semibold text-hero-fg hover:opacity-80 disabled:opacity-50">
                {x}
              </button>
              {i < s.aiIdeas.length - 1 && <span aria-hidden="true"> · </span>}
            </span>
          ))}
        </p>
      </section>

      {/* 2 · Galeri suasana: per kelompok satu sorotan besar + langit kecil — bukan grid kartu seragam */}
      <section className="mt-12 desk:mt-8">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <h2 className="font-display text-[clamp(24px,2.6vw,34px)] font-medium tracking-[-0.03em] desk:text-[19px]">{s.promptGallery}</h2>
          <nav aria-label={s.promptPresets} className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {(["all", ...PRESET_CATS] as const).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={cat === k}
                onClick={() => setCat(k)}
                className={cn(
                  "min-h-11 cursor-pointer border-b-2 text-[14px] font-semibold transition-colors desk:min-h-8 desk:text-[12.5px]",
                  cat === k ? "border-brand text-fg" : "border-transparent text-fg-3 hover:text-fg",
                )}
              >
                {s.promptCats[k]}
              </button>
            ))}
          </nav>
        </div>
        <div role="radiogroup" aria-label={s.promptPresets} className="mt-6 flex flex-col gap-10 desk:gap-7">
          {groups.map(({ k, items }) => (
            <div key={k} className="grid gap-4 md:grid-cols-[120px_minmax(0,1fr)] md:gap-8">
              <h3 className="font-display text-[20px] font-medium italic tracking-[-0.02em] text-fg-2 md:pt-1 desk:text-[15px]">{s.promptCats[k]}</h3>
              <div className="thin-scroll -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-x-3 sm:gap-y-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-6 desk:gap-x-2.5">
                {items.map((p, i) => (
                  <SkyTile key={p.id} p={p} big={i === 0} active={p.id === presetId} onPick={() => pick(p.id)} />
                ))}
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => pick("blank")} className="link-line mt-6 min-h-11 cursor-pointer text-[14px] font-semibold text-fg-2 hover:text-fg">
          {s.promptStartBlank}
        </button>
      </section>

      {/* 3 · Deskripsi + gaya → prompt jadi di lembar tinta */}
      <section className="mt-12 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] desk:mt-8 desk:gap-5">
        <div className="flex min-w-0 flex-col gap-5">
          <h2 className="font-display text-[clamp(24px,2.6vw,34px)] font-medium tracking-[-0.03em] desk:text-[19px]">{s.promptFields}</h2>
          <Field label={s.promptScene}>
            {({ id }) => (
              <textarea
                id={id}
                rows={4}
                maxLength={260}
                className={cn(inputClass, "h-auto min-h-[120px] resize-y py-3 leading-relaxed")}
                value={fields.scene}
                placeholder={s.promptScenePh}
                onChange={(e) => set("scene")(e.target.value)}
              />
            )}
          </Field>
          <div className="flex flex-col gap-2">
            <p className="text-[14px] font-semibold text-fg-2">{s.promptStyle}</p>
            <Segmented label={s.promptStyle} value={style} onChange={setStyle} options={STYLES.map((v) => ({ value: v, label: s.promptStyles[v] }))} />
          </div>
        </div>
        <div className="min-w-0 rounded-[18px] bg-ink p-5 text-ink-fg sm:p-7 desk:rounded-[12px] desk:p-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-[20px] font-medium tracking-[-0.02em] desk:text-[15px]">{s.promptFull}</h2>
            <span className={cn("text-[12.5px] tabular-nums text-ink-fg-2", long && !useUltra && "text-brand")}>{f(s.promptChars, { n: prompt.length })}</span>
          </div>
          <p className="mt-4 max-h-[340px] select-all overflow-auto whitespace-pre-wrap font-mono text-[13px] leading-relaxed text-ink-fg">{prompt}</p>
          <p className="mt-4 border-t border-white/10 pt-4 text-[13px] leading-relaxed text-ink-fg-2">{s.promptFullHint}</p>
        </div>
      </section>

      <ActionBar
        status={
          missing ? (
            <Status tone="warn">{s.promptPlaceholderWarn}</Status>
          ) : useUltra ? (
            <Status tone="ok">{f(s.promptUltraLen, { n: prompt.length, max: PROMPT_SOFT_LIMIT })}</Status>
          ) : long ? (
            <Status tone="warn">{f(s.promptLong, { n: prompt.length, max: PROMPT_SOFT_LIMIT })}</Status>
          ) : (
            <Status tone="ok">{s.promptReady}</Status>
          )
        }
      >
        <Button variant="outline" iconRight={<ArrowRight width={16} height={16} />} onClick={onBack}>
          {s.promptOpenConvert}
        </Button>
        <Button variant="primary" size="lg" icon={copied ? <Check width={18} height={18} /> : <Copy width={18} height={18} />} onClick={() => void copy(prompt)}>
          {s.copyPrompt}
        </Button>
      </ActionBar>

      <Drawer title={t.imgtools.drawer}>
        <div className="grid gap-x-10 gap-y-8 lg:grid-cols-2">
          <DrawerGroup title={s.promptMore}>
            {input("subject", s.promptSubject)}
            <div className="grid gap-5 sm:grid-cols-2">
              {input("top", s.promptTop)}
              {input("bottom", s.promptBottom)}
            </div>
            {input("avoid", s.promptAvoid)}
            {/* Ultra detail (admin): kolom cahaya, atmosfer, palet & detail ikut membentuk prompt */}
            {useUltra && ULTRA_KEYS.map((k) => <div key={k}>{input(k, ultraLabel[k], undefined, 240)}</div>)}
            {pro && (
              <div className="flex flex-col gap-2">
                <p className="text-[14px] font-semibold text-fg-2">{s.promptDetail}</p>
                <Segmented
                  label={s.promptDetail}
                  value={ultra ? "ultra" : "std"}
                  onChange={(v) => setUltra(v === "ultra")}
                  options={[
                    { value: "std", label: s.promptDetailStd },
                    { value: "ultra", label: s.promptDetailUltra },
                  ]}
                />
              </div>
            )}
          </DrawerGroup>
          <div className="flex min-w-0 flex-col gap-8">
            <DrawerGroup title={s.promptOnlyScene}>
              <p className="select-all whitespace-pre-wrap rounded-[10px] border-[1.5px] border-line p-4 font-mono text-[13px] leading-relaxed text-fg">{scene}</p>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="max-w-sm text-[13px] leading-relaxed text-fg-3">{s.promptOnlySceneHint}</p>
                <Button size="sm" variant="outline" icon={<Copy width={16} height={16} />} onClick={() => void copy(scene)}>
                  {s.copyScene}
                </Button>
              </div>
            </DrawerGroup>
            <DrawerGroup title={s.promptTipsTitle}>
              <ol className="flex flex-col gap-2.5">
                {s.promptTips.map((tip, i) => (
                  <li key={tip} className="flex gap-3 text-[14px] leading-relaxed text-fg-2">
                    <span aria-hidden="true" className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand text-[11px] font-bold text-on-brand ring-[1.5px] ring-fg">
                      {i + 1}
                    </span>
                    {tip}
                  </li>
                ))}
              </ol>
            </DrawerGroup>
          </div>
        </div>
      </Drawer>
    </div>
  );
}
