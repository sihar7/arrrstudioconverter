"use client";

import { useState } from "react";
import { Check, Copy, Download, Lock, Sparks, Trash } from "iconoir-react";
import { useT } from "@/hooks/useT";
import { useMeQuery } from "@/store/api/baseApi";
import { useToast } from "@/hooks/useToast";
import { ApiError } from "@/lib/utils";
import Segmented from "@/components/ui/Segmented";
import { Ill } from "@/components/imagetools/Fold";
import { ActionBar, Drawer, DrawerGroup, Stage, Status, ToolTop } from "@/components/imagetools/Studio";
import Button from "@/components/ui/Button";
import { SwitchTrack } from "@/components/ui/Switch";
import PageLoader from "@/components/shared/PageLoader";
import { cn } from "@/lib/utils";
import { AST_MODES, ENGINES, LAYERS, MODES, MODE_LAYERS, WEB_LAYERS, type AstMode, type Engine, type Mode } from "../_constants/obf.constants";
import { runDeobfuscate, runObfuscate } from "../_service/obfuscator.service";

const SAMPLE = `-- contoh script Luau
local Config = { name = "ArrStudio", version = 10, greeting = "halo dunia" }

local function announce(msg)
\tprint("[" .. Config.name .. "] " .. msg)
end

for i = 1, Config.version do
\tannounce("iterasi " .. i .. " dari " .. Config.greeting)
end`;

type Tab = "obfuscate" | "deobfuscate";

export default function ObfuscatorScreen() {
  const { t } = useT();
  const o = t.obf;
  const { data: me, isLoading } = useMeQuery();
  const isAdmin = Boolean(me?.user?.isAdmin);

  if (isLoading) return <PageLoader />;
  if (!isAdmin) return <AdminOnly title={o.adminOnly} body={o.adminOnlyBody} />;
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

function Tool() {
  const { t, f } = useT();
  const o = t.obf;
  const layerNames = t.landing.obfLayers; // judul 10 lapis (sinkron dengan landing)
  const toast = useToast();

  const [tab, setTab] = useState<Tab>("obfuscate");
  const [engine, setEngine] = useState<Engine>("lexer");
  const [astMode, setAstMode] = useState<AstMode>("full");
  const [mode, setMode] = useState<Mode>("advanced");
  const [selected, setSelected] = useState<Set<number>>(() => new Set(WEB_LAYERS));
  const [src, setSrc] = useState("");
  const [out, setOut] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [stats, setStats] = useState<{ label: string; value: string }[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const pickMode = (m: Mode) => {
    setMode(m);
    setSelected((prev) => {
      // pertahankan lapis Studio yang mungkin dipilih; set lapis web ke preset mode
      const next = new Set([...prev].filter((id) => !LAYERS.find((l) => l.id === id)?.web));
      MODE_LAYERS[m].forEach((id) => next.add(id));
      return next;
    });
  };

  const toggle = (id: number, web: boolean) => {
    if (!web) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const run = async () => {
    if (!src.trim()) {
      toast(o.emptyInput, "err");
      return;
    }
    setBusy(true);
    setCopied(false);
    try {
      if (tab === "deobfuscate") {
        const r = await runDeobfuscate(src);
        setOut(r.code);
        setNote(r.note);
        setStats([{ label: o.statApplied, value: f(o.decodedCount, { n: r.decoded }) }]);
      } else {
        const r = await runObfuscate({ source: src, engine, mode, layers: [...selected], astMode });
        setOut(r.code);
        setNote(engine === "astarr" ? o.astOneWayNote : null);
        const pct = r.before ? Math.round((r.after / r.before) * 100) : 0;
        const base = [
          { label: o.statBefore, value: `${r.before.toLocaleString()} B` },
          { label: o.statAfter, value: `${r.after.toLocaleString()} B · ${pct}%` },
        ];
        setStats(
          engine === "astarr"
            ? base
            : [...base, { label: o.statApplied, value: r.applied?.join(", ") || "—" }, { label: o.statSkipped, value: r.skipped?.join(", ") || "—" }],
        );
      }
    } catch (e) {
      toast(e instanceof ApiError ? e.message : "Gagal memproses", "err");
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!out) return;
    try {
      await navigator.clipboard.writeText(out);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast("Gagal menyalin", "err");
    }
  };

  const download = () => {
    if (!out) return;
    const blob = new Blob([out], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = tab === "deobfuscate" ? "deobfuscated.lua" : "obfuscated.lua";
    a.click();
    URL.revokeObjectURL(url);
  };

  const modeLabels: Record<Mode, string> = { basic: o.modeBasic, standard: o.modeStandard, advanced: o.modeAdvanced };
  const lines = src ? src.split("\n").length : 0;

  return (
    <div className="flex flex-col">
      <ToolTop title={o.title} meta={<span className="block max-w-3xl text-pretty">{o.sub}</span>} />

      {/* Dua lembar: sumber (kertas) → hasil (tinta) */}
      <Stage>
        <div className="grid gap-3 lg:grid-cols-2 sm:gap-4">
          <section className="flex min-w-0 flex-col overflow-hidden rounded-[12px] bg-surface ring-1 ring-inset ring-line desk:rounded-[8px]">
            <div className="flex min-h-12 items-center justify-between gap-3 px-4 pt-2">
              <h2 className="text-[14px] font-semibold text-fg desk:text-[12.5px]">{o.inputLabel}</h2>
              <div className="flex items-center gap-1">
                <Button size="sm" variant="subtle" icon={<Sparks width={15} height={15} />} onClick={() => setSrc(SAMPLE)}>
                  {o.sample}
                </Button>
                <Button size="sm" variant="subtle" icon={<Trash width={15} height={15} />} disabled={!src} onClick={() => setSrc("")}>
                  {o.clear}
                </Button>
              </div>
            </div>
            <textarea
              value={src}
              onChange={(e) => setSrc(e.target.value)}
              spellCheck={false}
              aria-label={o.inputLabel}
              placeholder={o.inputPh}
              className="h-[440px] w-full resize-y bg-transparent px-4 py-3 font-mono text-[13px] leading-relaxed text-fg outline-none placeholder:text-fg-3 max-sm:h-[300px]"
            />
          </section>
          <section className="flex min-w-0 flex-col overflow-hidden rounded-[12px] bg-ink text-ink-fg desk:rounded-[8px]">
            <div className="flex min-h-12 items-center justify-between gap-3 px-4 pt-2">
              <h2 className="text-[14px] font-semibold desk:text-[12.5px]">{tab === "deobfuscate" ? o.tabDeobfuscate : o.outputLabel}</h2>
              <div className="flex items-center gap-1">
                <Button size="sm" variant="subtle" className="text-ink-fg-2 hover:text-ink-fg" icon={copied ? <Check width={15} height={15} /> : <Copy width={15} height={15} />} onClick={copy} disabled={!out}>
                  {copied ? o.copied : o.copy}
                </Button>
                <Button size="sm" variant="subtle" className="text-ink-fg-2 hover:text-ink-fg" icon={<Download width={15} height={15} />} onClick={download} disabled={!out}>
                  {o.download}
                </Button>
              </div>
            </div>
            <textarea
              value={out}
              readOnly
              spellCheck={false}
              aria-label={o.outputLabel}
              placeholder={o.outputPh}
              className="h-[440px] w-full resize-y bg-transparent px-4 py-3 font-mono text-[13px] leading-relaxed text-ink-fg outline-none placeholder:text-ink-fg-2 max-sm:h-[300px]"
            />
            {note && <p className="border-t border-white/10 px-4 py-3 text-[13px] leading-relaxed text-ink-fg-2">{note}</p>}
          </section>
        </div>
      </Stage>

      <ActionBar
        lead={
          <Segmented<Tab>
            label={o.title}
            value={tab}
            onChange={setTab}
            className="w-full sm:w-[240px]"
            options={[
              { value: "obfuscate", label: o.tabObfuscate },
              { value: "deobfuscate", label: o.tabDeobfuscate },
            ]}
          />
        }
        status={
          busy ? (
            <Status tone="busy">{o.processing}</Status>
          ) : stats ? (
            <Status tone="ok">{stats.map((x) => `${x.label} ${x.value}`).join(" · ")}</Status>
          ) : !src.trim() ? (
            <Status>{o.emptyInput}</Status>
          ) : (
            <Status>
              {f(o.linesReady, { n: lines })}
              {tab === "obfuscate" && ` · ${engine === "lexer" ? `${o.engineLexer} ${modeLabels[mode]}` : `${o.engineAstarr} ${astMode === "lite" ? o.astLite : o.astFull}`}`}
            </Status>
          )
        }
      >
        <Button variant="primary" size="lg" loading={busy} disabled={!src.trim()} icon={<Lock width={18} height={18} />} onClick={run}>
          {busy ? o.processing : tab === "deobfuscate" ? o.runDeob : o.run}
        </Button>
      </ActionBar>

      {tab === "obfuscate" && (
        <Drawer title={t.imgtools.drawer} meta={engine === "lexer" ? modeLabels[mode] : astMode === "lite" ? o.astLite : o.astFull}>
          <div className="flex flex-col gap-8">
            <div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
              <DrawerGroup title={o.engineLabel}>
                <Segmented<Engine> label={o.engineLabel} value={engine} onChange={setEngine} options={ENGINES.map((e) => ({ value: e, label: e === "lexer" ? o.engineLexer : o.engineAstarr }))} />
                <p className="text-[13px] leading-relaxed text-fg-3">{o.engineHint[engine]}</p>
              </DrawerGroup>
              {engine === "lexer" ? (
                <DrawerGroup title={o.modeLabel}>
                  <Segmented<Mode> label={o.modeLabel} value={mode} onChange={pickMode} options={MODES.map((m) => ({ value: m, label: modeLabels[m] }))} />
                  <p className="text-[13px] leading-relaxed text-fg-3">{o.modeHint[mode]}</p>
                </DrawerGroup>
              ) : (
                <DrawerGroup title={o.astModeLabel}>
                  <Segmented<AstMode> label={o.astModeLabel} value={astMode} onChange={setAstMode} options={AST_MODES.map((a) => ({ value: a, label: a === "lite" ? o.astLite : o.astFull }))} />
                  <p className="text-[13px] leading-relaxed text-fg-3">{o.astHint[astMode]}</p>
                </DrawerGroup>
              )}
            </div>

            {/* Pemilih lapis (hanya engine lexer; AST ARR pakai preset level) — baris bersakelar, bukan ubin */}
            {engine === "lexer" && (
              <DrawerGroup title={o.layersLabel}>
                <ul className="grid gap-x-10 md:grid-cols-2">
                  {LAYERS.map((L) => {
                    const on = selected.has(L.id);
                    const title = layerNames[L.id - 1]?.title ?? `Lapis ${L.id}`;
                    return (
                      <li key={L.id} className="border-b border-[var(--hairline)]">
                        <button
                          type="button"
                          onClick={() => toggle(L.id, L.web)}
                          role="switch"
                          aria-checked={on}
                          disabled={!L.web}
                          className="flex min-h-12 w-full cursor-pointer items-center gap-3 text-left disabled:cursor-not-allowed"
                        >
                          <span className="font-mono text-[12px] tabular-nums text-fg-3">{String(L.id).padStart(2, "0")}</span>
                          <span className={cn("min-w-0 flex-1 truncate text-[14px] font-medium", L.web ? "text-fg" : "text-fg-3")}>{title}</span>
                          {L.web ? <SwitchTrack on={on} size="sm" /> : <span className="text-[12.5px] text-fg-3">{o.studioBadge}</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <p className="text-[13px] leading-relaxed text-fg-3">{o.studioNote}</p>
              </DrawerGroup>
            )}
          </div>
        </Drawer>
      )}
    </div>
  );
}
