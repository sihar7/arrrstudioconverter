"use client";

import { useId, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, ListSelect, ShieldCheck, Trash, WarningTriangle, Xmark } from "iconoir-react";
import { cn } from "@/lib/utils";
import { useAppSelector } from "@/store/hooks";
import { useT } from "@/hooks/useT";
import { useToast } from "@/hooks/useToast";
import { useConfirm } from "@/hooks/useConfirm";
import { useSelectMode } from "@/hooks/useSelectMode";
import SelectionDock from "@/components/shared/SelectionDock";
import CardBox from "@/components/shared/CardBox";
import { AccountPicker } from "@/components/shared/RobloxAccounts";
import EmptyState from "@/components/shared/EmptyState";
import TwoTone from "@/components/ui/TwoTone";
import { Curl, Petal, Rays } from "@/components/shared/Doodles";
import { Ill, StepMark } from "@/components/roblox/PaperBits";
import Button from "@/components/ui/Button";
import { buttonClass } from "@/components/ui/buttonStyles";
import { Input, Select, Textarea } from "@/components/ui/Field";
import Segmented from "@/components/ui/Segmented";
import Switch from "@/components/ui/Switch";
import Spinner from "@/components/ui/Spinner";
import { SfSpoof } from "@/components/icons/SfIcons";
import { MAX_IDS, useSpoof, type SpoofSettings } from "../_hooks/useSpoof";
import { parseAssetIds } from "../_service/spoof.service";
import SpoofResultCard from "./SpoofResultCard";
import SpoofResultGroup from "./SpoofResultGroup";
import { SPOOF_KINDS, type SpoofWant } from "@/type/spoof";

/** Satu langkah besar: nomor di rel kiri (bergaris penghubung), judul display, isi lega */
function Step({ n, title, sub, last, done, children }: { n: number; title: string; sub?: ReactNode; last?: boolean; done?: boolean; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="relative grid grid-cols-[44px_minmax(0,1fr)] gap-x-5 sm:gap-x-8 desk:grid-cols-[32px_minmax(0,1fr)] desk:gap-x-5">
      {!last && <span aria-hidden="true" className="absolute bottom-0 left-[21.25px] top-12 w-[1.5px] bg-line-2 desk:left-[15.25px] desk:top-9" />}
      <StepMark n={n} done={done} className="relative" />
      <div className={cn("min-w-0", !last && "pb-14 desk:pb-8")}>
        <h2 id={id} className="pt-1 font-display text-[clamp(24px,2.4vw,32px)] font-medium leading-tight tracking-[-0.035em] desk:pt-0.5 desk:text-[19px]">
          {title}
        </h2>
        {sub && <p className="mt-1.5 max-w-[60ch] text-[15px] leading-relaxed text-fg-2 desk:text-[13px]">{sub}</p>}
        <div className="mt-6 desk:mt-4">{children}</div>
      </div>
    </section>
  );
}

/** Baris pengaturan di langkah 3 */
function Row({ label, hint, htmlFor, children }: { label: string; hint?: ReactNode; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="grid gap-3 border-b border-line/70 py-5 md:grid-cols-[minmax(0,200px)_minmax(0,1fr)] md:gap-8 desk:py-3.5 desk:md:grid-cols-[160px_minmax(0,1fr)]">
      <div className="min-w-0">
        {htmlFor ? (
          <label htmlFor={htmlFor} className="text-[15px] font-semibold text-fg desk:text-[13px]">
            {label}
          </label>
        ) : (
          <p className="text-[15px] font-semibold text-fg desk:text-[13px]">{label}</p>
        )}
        {hint && <p className="mt-1 text-[13px] leading-relaxed text-fg-3 desk:text-[12px]">{hint}</p>}
      </div>
      <div className="min-w-0 md:self-center">{children}</div>
    </div>
  );
}

/**
 * Spoof aset (animasi, audio, gambar, mesh, model, video) sebagai alur langkah besar:
 * 1 Pilih cara (upload ulang / beri akses) → 2 Tempel asset ID → 3 Tujuan + tombol mulai → Hasil.
 * Logika (useSpoof, konfirmasi Open Use, pilih & hapus riwayat) tidak diubah.
 */
export default function SpoofScreen() {
  const { t, f } = useT();
  const S = t.spoof;
  const u = t.upload;
  const roblox = useAppSelector((s) => s.roblox);
  const sp = useSpoof();
  const toast = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const uid = useId();

  const [kind, setKind] = useState<SpoofWant>("auto");
  const [text, setText] = useState("");
  const [settings, setSettings] = useState<SpoofSettings>(() => ({
    autoUpload: true,
    creatorType: roblox.creatorType,
    creatorId: roblox.creatorId,
    permission: roblox.defaultPermission,
    placeId: roblox.placeId,
  }));
  const set = (p: Partial<SpoofSettings>) => setSettings((s) => ({ ...s, ...p }));
  // "access" = ID tetap, game diberi izin pakai; "reupload" = unduh + upload ulang jadi ID baru
  const [action, setAction] = useState<"reupload" | "access">("reupload");
  const access = action === "access";
  // Tujuan akses: komunitas (default ID grup dari pengaturan), game, atau publik (Open Use, tanpa ID tujuan)
  const [grantKind, setGrantKind] = useState<"group" | "place" | "open">("group");
  const [groupId, setGroupId] = useState(() => (roblox.creatorType === "group" ? roblox.creatorId : ""));
  const openUse = grantKind === "open";
  const grantId = grantKind === "group" ? groupId : openUse ? "" : settings.placeId;

  const ids = parseAssetIds(text, MAX_IDS);
  const hasKey = Boolean(roblox.apiKey);
  const placeValid = /^\d{1,20}$/.test(settings.placeId);
  const creatorOk = /^\d{1,20}$/.test(settings.creatorId);
  const placeOk = !settings.autoUpload || settings.permission !== "place" || placeValid;
  const grantOk = openUse || /^\d{1,20}$/.test(grantId);
  const ready = access ? hasKey && grantOk : hasKey && creatorOk && placeOk;
  const running = sp.pending.filter((p) => !p.error);
  // Alasan tombol mulai nonaktif — satu kalimat, urut dari yang paling awal di alur
  // Tanpa key: peringatan + tombol Atur sudah ada di atas tombol → tidak diulang di sini
  const why = !hasKey
    ? null
    : !ids.length
      ? S.whyNoIds
      : access
        ? grantOk
          ? null
          : S.whyGrant
        : !creatorOk
          ? S.whyCreator
          : !placeOk
            ? S.whyPlace
            : null;

  // Hasil kembar digabung: satu baris per pesan (bukan puluhan baris pesan yang sama)
  const groups = useMemo(() => {
    const map = new Map<string, { key: string; ok: boolean; message: string; ids: string[]; grant: boolean }>();
    const add = (key: string, ok: boolean, message: string, id: string, grant: boolean) => {
      const g = map.get(key) ?? { key, ok, message, ids: [], grant };
      g.ids.push(id);
      map.set(key, g);
    };
    for (const g of sp.grants) {
      const msg =
        g.error ??
        (g.newId
          ? f(S.grantDoneOpenReplaced, { id: g.newId })
          : g.target.kind === "open"
            ? S.grantDoneOpen
            : f(g.target.kind === "group" ? S.grantDoneGroup : S.grantDone, { id: g.target.id }));
      add(`grant:${g.error ? "err" : "ok"}:${msg}`, !g.error, msg, g.assetId, true);
    }
    for (const p of sp.pending) if (p.error) add(`spoof:${p.error}`, false, p.error, p.sourceId, false);
    // Gagal di atas, berhasil di bawah
    return [...map.values()].sort((a, b) => Number(a.ok) - Number(b.ok));
  }, [sp.grants, sp.pending, S, f]);
  const idsRef = useRef<HTMLTextAreaElement>(null);
  const refill = (list: string[]) => {
    setText(list.join("\n"));
    idsRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    idsRef.current?.focus({ preventScroll: true });
  };

  const recordIds = useMemo(() => sp.items.map((r) => r.id), [sp.items]);
  const [asking, setAsking] = useState(false);
  const sel = useSelectMode(recordIds, undefined, asking);
  const { selecting, picked } = sel;
  const selected = recordIds.filter((id) => picked.has(id));

  /** ids → hapus terpilih; tanpa ids → semua. Selalu minta konfirmasi dulu */
  const removeRecords = async (ids?: string[]) => {
    const n = ids?.length ?? sp.items.length;
    if (!n) return;
    setAsking(true);
    const yes = await confirm(f(ids ? S.deleteSelConfirm : S.deleteAllConfirm, { n }));
    setAsking(false);
    if (!yes || !(await sp.remove(ids))) return;
    toast(f(S.deleted, { n }), "ok");
    sel.exit();
  };

  /** Hapus semua: baris hasil izin/gagal langsung ditutup; catatan spoof tersimpan → konfirmasi dulu */
  const clearAll = async () => {
    sp.clearResults();
    if (sp.items.length) await removeRecords();
  };

  const submit = async () => {
    if (!ready || !ids.length || sp.busy) return;
    // Open Use permanen (Roblox tidak bisa mengembalikannya ke privat) → selalu minta konfirmasi
    if (access && openUse) {
      setAsking(true);
      const yes = await confirm(f(S.openConfirm, { n: ids.length }), { title: S.openConfirmTitle, confirmLabel: S.openConfirmOk, variant: "primary" });
      setAsking(false);
      if (!yes) return;
    }
    if (access) void sp.grant(ids, { kind: grantKind, id: grantId });
    else void sp.start(ids, kind, settings);
    setText("");
  };

  const methods = [
    { value: "reupload" as const, title: S.actionReupload, sub: S.actionReuploadSub, ill: "icon-upload" },
    { value: "access" as const, title: S.actionAccess, sub: S.actionAccessSub, ill: "icon-approve" },
  ];
  const hasResults = sp.items.length > 0 || groups.length > 0 || running.length > 0;

  return (
    <div className={cn("flex flex-col gap-14 pb-24 desk:gap-8", selecting && "pb-36")}>
      {/* Kepala halaman ala hero landing */}
      <header className="rise relative isolate grid items-center gap-6 overflow-hidden rounded-[18px] bg-hero px-6 py-8 text-hero-fg sm:px-10 sm:py-11 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)] desk:rounded-[14px] desk:px-7 desk:py-6">
        <Petal className="pointer-events-none absolute -right-10 -top-12 -z-10 w-[160px] rotate-12 text-[color-mix(in_oklab,var(--brand)_55%,#fff)] opacity-[0.08] light:opacity-100" />
        <Curl className="pointer-events-none absolute bottom-5 left-[56%] w-10 text-hero-fg/50 max-lg:hidden desk:hidden" />
        <div className="min-w-0">
          <p className="eyebrow !text-hero-fg-2">{S.eyebrow}</p>
          <h1 className="relative mt-4 font-display text-[clamp(32px,4.4vw,54px)] font-medium leading-[1.12] tracking-[-0.04em] desk:mt-2 desk:text-[28px]">
            <Rays className="absolute -left-5 -top-4 w-5 text-hero-fg max-sm:hidden desk:hidden" />
            <TwoTone text={S.title} />
          </h1>
          <p className="mt-4 max-w-[52ch] text-[15px] leading-relaxed text-hero-fg-2 desk:mt-2 desk:text-[13px]">{S.sub}</p>
        </div>
        <div className="relative mx-auto w-full max-w-[300px] max-lg:hidden desk:max-w-[200px]">
          <span aria-hidden="true" className="absolute inset-x-[6%] bottom-0 top-[16%] -z-10 rounded-t-full bg-[var(--hero-halo)]" />
          <Ill name="smart" w={1099} h={827} eager className="hero-float w-full" />
        </div>
      </header>

      <form
        className="rise mx-auto flex w-full max-w-[960px] flex-col"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        {/* ── 1 · Pilih cara ── */}
        <Step n={1} title={S.step1} done>
          <div role="radiogroup" aria-label={S.action} className="grid gap-4 sm:grid-cols-2 desk:gap-3">
            {methods.map((m) => {
              const on = action === m.value;
              return (
                <button
                  key={m.value}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setAction(m.value)}
                  className={cn(
                    "group flex cursor-pointer items-start gap-4 rounded-[14px] p-5 text-left ring-[1.5px] transition-[background-color,box-shadow,translate] duration-200 active:translate-y-px desk:rounded-[10px] desk:p-3.5",
                    on ? "bg-brand-soft ring-fg" : "bg-surface ring-line hover:-translate-y-0.5 hover:ring-fg-3 light:shadow-[var(--elev-2)] light:ring-transparent light:hover:ring-line-2",
                  )}
                >
                  <span className="ill-plate ill-plate-sm shrink-0">
                    <Ill name={m.ill} w={192} h={192} className="size-14 transition-transform duration-500 group-hover:-rotate-6 desk:size-10" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-3">
                      <span className="text-[18px] font-semibold tracking-[-0.015em] text-fg desk:text-[14px]">{m.title}</span>
                      <span
                        aria-hidden="true"
                        className={cn("grid size-5 shrink-0 place-items-center rounded-full ring-[1.5px]", on ? "bg-brand ring-fg" : "ring-line-2")}
                      >
                        {on && <span className="size-1.5 rounded-full bg-fg" />}
                      </span>
                    </span>
                    <span className="mt-1.5 block text-[14px] leading-relaxed text-fg-2 desk:text-[12.5px]">{m.sub}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </Step>

        {/* ── 2 · Tempel asset ID ── */}
        <Step n={2} title={S.step2} sub={f(S.idsHint, { n: MAX_IDS })} done={ids.length > 0}>
          <label htmlFor={`${uid}-ids`} className="sr-only">
            {S.ids}
          </label>
          <Textarea
            ref={idsRef}
            id={`${uid}-ids`}
            rows={4}
            className="min-h-32 font-mono text-[14px]"
            placeholder={S.idsPlaceholder}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                void submit();
              }
            }}
          />
          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <p className={cn("text-[14px] font-medium desk:text-[12.5px]", ids.length ? "text-fg" : "text-fg-3")} aria-live="polite">
              {f(S.idsCount, { n: ids.length })}
            </p>
            {!access && (
              <div className="flex w-full flex-col gap-1.5 sm:w-[260px]">
                <label htmlFor={`${uid}-kind`} className="text-[13px] font-semibold text-fg-2 desk:text-[12px]">
                  {S.kind}
                </label>
                <Select id={`${uid}-kind`} value={kind} onChange={(e) => setKind(e.target.value as SpoofWant)}>
                  {(["auto", ...SPOOF_KINDS] as const).map((k) => (
                    <option key={k} value={k}>
                      {S.kinds[k]}
                    </option>
                  ))}
                </Select>
              </div>
            )}
          </div>
          {!access && kind === "auto" && <p className="mt-2 text-[13px] leading-relaxed text-fg-3 desk:text-[12px]">{S.kindAutoHint}</p>}
        </Step>

        {/* ── 3 · Tujuan + mulai ── */}
        <Step n={3} title={access ? S.step3Access : S.step3Reupload} last>
          <div className="flex flex-col border-t-[1.5px] border-fg">
            {!hasKey && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/70 py-5 desk:py-3.5">
                <p className="flex max-w-[60ch] items-start gap-2 text-[14px] font-medium text-fg desk:text-[12.5px]">
                  <WarningTriangle width={18} height={18} className="mt-0.5 shrink-0 text-warn" aria-hidden="true" /> {S.needKey}
                </p>
                <Link href="/settings" className={buttonClass("outline", "sm")}>
                  {t.converter.panel.setupKey} <ArrowUpRight aria-hidden="true" />
                </Link>
              </div>
            )}
            <Row label={t.settings.usingAccount}>
              <AccountPicker align="left" className="w-fit" />
            </Row>

            {access ? (
              <>
                <Row label={S.grantTo}>
                  <Segmented
                    label={S.grantTo}
                    value={grantKind}
                    className="max-w-[420px]"
                    options={[
                      { value: "group", label: S.grantToGroup },
                      { value: "place", label: S.grantToPlace },
                      { value: "open", label: S.grantToOpen },
                    ]}
                    onChange={setGrantKind}
                  />
                </Row>
                {openUse ? (
                  <p className="border-b border-line/70 py-5 text-[14px] leading-relaxed text-fg-2 desk:py-3.5 desk:text-[12.5px]">{S.accessOpenHint}</p>
                ) : (
                  <Row
                    label={grantKind === "group" ? S.groupIdLabel : u.placeId}
                    hint={grantKind === "group" ? S.accessGroupHint : S.accessPlaceHint}
                    htmlFor={`${uid}-grant`}
                  >
                    <Input
                      id={`${uid}-grant`}
                      inputMode="numeric"
                      className="max-w-[320px] font-mono"
                      value={grantId}
                      onChange={(e) => {
                        const v = e.target.value.replace(/\D/g, "");
                        if (grantKind === "group") setGroupId(v);
                        else set({ placeId: v });
                      }}
                    />
                  </Row>
                )}
              </>
            ) : (
              <>
                <Row label={S.autoUpload} hint={S.autoUploadHint}>
                  <Switch label={<span className="sr-only">{S.autoUpload}</span>} checked={settings.autoUpload} onChange={(autoUpload) => set({ autoUpload })} />
                </Row>
                <Row label={u.creator} hint={settings.creatorType === "group" ? S.groupHint : undefined}>
                  <div className="grid gap-3 sm:grid-cols-[170px_minmax(0,1fr)]">
                    <Segmented
                      label={u.creator}
                      value={settings.creatorType}
                      options={[
                        { value: "user", label: u.user },
                        { value: "group", label: u.group },
                      ]}
                      onChange={(creatorType) => set({ creatorType })}
                    />
                    <Input
                      aria-label={f(u.creatorId, { type: settings.creatorType === "user" ? u.user : u.group })}
                      placeholder={f(u.creatorId, { type: settings.creatorType === "user" ? u.user : u.group })}
                      inputMode="numeric"
                      className="font-mono"
                      value={settings.creatorId}
                      onChange={(e) => set({ creatorId: e.target.value.replace(/\D/g, "") })}
                    />
                  </div>
                </Row>
                {settings.autoUpload && (
                  <>
                    <Row
                      label={u.permission}
                      hint={settings.permission === "place" ? u.permPlaceHint : settings.permission === "public" ? u.permPublicHint : undefined}
                    >
                      <Segmented
                        label={u.permission}
                        value={settings.permission}
                        className="max-w-[420px]"
                        options={[
                          { value: "none", label: u.permNone },
                          { value: "place", label: u.permPlace },
                          { value: "public", label: u.permPublic },
                        ]}
                        onChange={(permission) => set({ permission })}
                      />
                    </Row>
                    {settings.permission === "place" && (
                      <Row label={u.placeId} htmlFor={`${uid}-place`}>
                        <Input
                          id={`${uid}-place`}
                          inputMode="numeric"
                          className="max-w-[320px] font-mono"
                          value={settings.placeId}
                          onChange={(e) => set({ placeId: e.target.value.replace(/\D/g, "") })}
                        />
                      </Row>
                    )}
                  </>
                )}
              </>
            )}
          </div>

          {/* Aksi utama + alasan bila belum bisa */}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5 desk:mt-5">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full sm:w-auto"
              disabled={!ready || !ids.length || sp.busy}
              loading={sp.busy}
              icon={access ? <ShieldCheck width={20} height={20} /> : <SfSpoof size={20} />}
            >
              {access
                ? ids.length > 1
                  ? f(S.grantMany, { n: ids.length })
                  : S.grantStart
                : ids.length > 1
                  ? f(S.startMany, { n: ids.length })
                  : S.start}
            </Button>
            <p className={cn("text-[14px] leading-snug desk:text-[12.5px]", why ? "font-medium text-fg-2" : "text-fg-3")} aria-live="polite">
              {sp.busy ? S.busyNote : why}
            </p>
          </div>
          <p className="mt-5 max-w-[70ch] text-[13px] leading-relaxed text-fg-3 desk:text-[12px]">{S.accessNote}</p>
        </Step>
      </form>

      {/* ── Hasil ── */}
      <section aria-labelledby={`${uid}-res`} className="rise mx-auto w-full max-w-[960px]">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div>
            <h2 id={`${uid}-res`} className="font-display text-[clamp(26px,2.6vw,34px)] font-medium leading-tight tracking-[-0.035em] desk:text-[20px]">
              {S.resultsTitle}
            </h2>
            <p className="mt-1 text-[15px] text-fg-2 desk:text-[13px]">{S.resultsSub}</p>
          </div>
          {(sp.items.length > 0 || groups.length > 0) && (
            <div className="flex gap-1.5">
              {sp.items.length > 0 && (
                <Button
                  size="sm"
                  variant={selecting ? "primary" : "subtle"}
                  icon={selecting ? <Xmark width={15} height={15} /> : <ListSelect width={15} height={15} />}
                  onClick={() => (selecting ? sel.exit() : sel.start())}
                  aria-pressed={selecting}
                >
                  {selecting ? S.cancelSelect : S.select}
                </Button>
              )}
              {!selecting && (
                <Button size="sm" variant="subtle" disabled={sp.busy} icon={<Trash width={15} height={15} />} onClick={() => void clearAll()}>
                  {S.clear}
                </Button>
              )}
            </div>
          )}
        </div>

        <CardBox as="div" className="mt-6 overflow-hidden desk:mt-4">
          {groups.map((g) => (
            <SpoofResultGroup
              key={g.key}
              ok={g.ok}
              message={g.message}
              ids={g.ids}
              onDismiss={() => (g.grant ? sp.dismissGrant(g.ids) : sp.dismiss(g.ids))}
              onRefill={g.ok ? undefined : () => refill(g.ids)}
            />
          ))}
          {running.map((p) => (
            <div key={`run-${p.sourceId}`} className="flex items-center gap-3 border-b border-[var(--hairline)] px-5 py-4 text-[14px] desk:px-4 desk:py-3 desk:text-[13px]">
              <Spinner className="size-4 text-fg-3" />
              <span className="min-w-0 flex-1 truncate text-fg-2">
                {S.working} <span className="font-mono text-fg">{p.sourceId}</span>
              </span>
            </div>
          ))}
          {selecting && <p className="fade-swap border-b border-[var(--hairline)] px-5 py-2.5 text-[13px] text-fg-3 desk:px-4">{S.selectHint}</p>}
          {sp.items.map((rec) => (
            <SpoofResultCard
              key={rec.id}
              rec={rec}
              uploading={running.some((p) => p.sourceId === rec.sourceId)}
              onUploadNow={() => void sp.uploadNow(rec, settings)}
              selecting={selecting}
              selected={picked.has(rec.id)}
              onToggle={(shift) => sel.toggle(rec.id, shift)}
              onLongPress={() => sel.start(rec.id)}
            />
          ))}
          {sp.loaded && !hasResults && !sp.grants.length && <EmptyState icon={<SfSpoof size={24} />} title={S.emptyTitle} sub={S.emptySub} />}
          {!sp.loaded && (
            <div className="grid place-items-center py-16">
              <Spinner className="size-5 text-fg-3" />
            </div>
          )}
        </CardBox>
      </section>

      {/* Dock aksi mode pilih — sama seperti Riwayat */}
      <SelectionDock
        open={selecting}
        count={selected.length}
        label={selected.length ? t.common.pickedWord : t.common.tapToSelect}
        onExit={sel.exit}
        quick={[
          selected.length === recordIds.length
            ? { key: "none", label: S.selectNone, n: 0, onClick: () => sel.pick([]) }
            : { key: "all", label: S.selectAll, n: recordIds.length, onClick: () => sel.pick(recordIds) },
        ]}
      >
        <Button variant="danger" size="sm" disabled={!selected.length} onClick={() => void removeRecords(selected)} icon={<Trash aria-hidden="true" />}>
          {f(S.deleteSelected, { n: selected.length })}
        </Button>
      </SelectionDock>
      {confirmDialog}
    </div>
  );
}
