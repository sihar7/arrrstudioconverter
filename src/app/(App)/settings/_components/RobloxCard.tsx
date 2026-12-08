"use client";

import { useState } from "react";
import { Eye, EyeClosed, NavArrowDown, OpenNewWindow, WarningTriangle } from "iconoir-react";
import Url from "@/Url/Url";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { updateRoblox } from "@/store/slices/robloxSlice";
import { useMeQuery } from "@/store/api/baseApi";
import { cn } from "@/lib/utils";
import { useT } from "@/hooks/useT";
import TwoTone from "@/components/ui/TwoTone";
import Switch from "@/components/ui/Switch";
import Segmented from "@/components/ui/Segmented";
import { Input } from "@/components/ui/Field";
import Spinner from "@/components/ui/Spinner";
import { Curl, Petal, Rays } from "@/components/shared/Doodles";
import { Ill } from "@/components/roblox/PaperBits";
import { useKeyCheck } from "../_hooks/useKeyCheck";
import RobloxIdentity from "./RobloxProfileCard";
import AccountSwitcher from "./AccountSwitcher";
import { SettingRow } from "./SettingsGroup";

type Conn = "none" | "unchecked" | "ok" | "bad";

function useConn(): Conn {
  const r = useAppSelector((s) => s.roblox);
  return !r.apiKey ? "none" : !r.keyCheck ? "unchecked" : r.keyCheck.ok ? "ok" : "bad";
}

/**
 * Panel utama Pengaturan (gaya hero landing): status koneksi Roblox sebagai judul besar, identitas pemilik key,
 * dan kolom API key + tombol Cek dalam satu kapsul. Alur simpan key (redux + aturan "Ingat") tidak diubah.
 */
export default function ConnectionHero() {
  const dispatch = useAppDispatch();
  const r = useAppSelector((s) => s.roblox);
  const { data: me } = useMeQuery();
  const { t, f } = useT();
  const s = t.settings;
  const [show, setShow] = useState(false);
  const kc = useKeyCheck();
  const res = r.keyCheck;
  const conn = useConn();
  const loggedIn = Boolean(me?.user);
  const title = { none: s.connNone, unchecked: s.connUnchecked, ok: s.connOk, bad: s.connBad }[conn];
  const sub = { none: s.connNoneSub, unchecked: s.connUncheckedSub, ok: s.connOkSub, bad: s.connBadSub }[conn];
  // Tombol Cek nonaktif → alasannya ditulis (kosong: sudah tertulis di sub judul)
  const why = !loggedIn ? t.converter.loginToUpload : r.apiKey && r.apiKey.length < 20 ? s.apiKeyPlaceholder : null;
  const canCheck = loggedIn && r.apiKey.length >= 20 && !kc.checking;

  return (
    <section
      aria-labelledby="conn-title"
      className="rise relative z-10 isolate grid items-center gap-8 rounded-[18px] bg-hero px-6 py-8 text-hero-fg sm:px-10 sm:py-11 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)] lg:gap-10 desk:gap-6 desk:rounded-[14px] desk:px-7 desk:py-6"
    >
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]">
        <Petal className="pointer-events-none absolute -right-10 -top-12 w-[160px] rotate-12 text-[color-mix(in_oklab,var(--brand)_55%,#fff)] opacity-[0.08] light:opacity-100 desk:w-[110px]" />
      </span>
      <Curl className="pointer-events-none absolute bottom-5 left-[58%] w-10 text-hero-fg/50 max-lg:hidden desk:hidden" />

      <div className="min-w-0">
        <p className="eyebrow !text-hero-fg-2">{s.title}</p>
        <h1 id="conn-title" className="relative mt-4 font-display text-[clamp(32px,4.2vw,52px)] font-medium leading-[1.12] tracking-[-0.04em] [text-wrap:balance] desk:mt-2 desk:text-[28px]">
          <Rays className="absolute -left-5 -top-4 w-5 text-hero-fg max-sm:hidden desk:hidden" />
          <TwoTone text={title} />
        </h1>
        <p className="mt-3 max-w-[48ch] text-[15px] leading-relaxed text-hero-fg-2 desk:text-[13px]" aria-live="polite">
          {sub}
          {res?.name && conn !== "none" && <span className="font-medium text-hero-fg"> · {res.name}</span>}
        </p>

        <div className="mt-6 desk:mt-4">
          <RobloxIdentity />
        </div>

        {/* Kapsul API key: input · lihat · Cek — seperti kolom link di hero landing */}
        <form
          className="mt-6 max-w-[560px] desk:mt-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (canCheck) void kc.check();
          }}
        >
          <label htmlFor="rbx-key" className="mb-2 block text-[13px] font-semibold text-hero-fg-2 desk:text-[12px]">
            {s.apiKey}
          </label>
          <div className="flex items-center gap-1 rounded-full border-[1.5px] border-hero-fg p-1 pl-5 transition-shadow duration-200 focus-within:shadow-[0_0_0_4px_color-mix(in_oklab,var(--hero-fg)_18%,transparent)] light:bg-[color-mix(in_oklab,var(--hero-bg)_70%,#fff)] desk:rounded-[10px] desk:pl-3">
            <input
              id="rbx-key"
              type={show ? "text" : "password"}
              autoComplete="off"
              spellCheck={false}
              placeholder={s.apiKeyPlaceholder}
              value={r.apiKey}
              aria-invalid={Boolean(kc.error) || undefined}
              aria-describedby={kc.error ? "rbx-key-err" : why ? "rbx-key-why" : undefined}
              onChange={(e) => dispatch(updateRoblox({ apiKey: e.target.value.trim() }))}
              className="h-11 min-w-0 flex-1 bg-transparent font-mono text-[13.5px] text-hero-fg placeholder:font-sans placeholder:text-hero-fg-2/80 focus:outline-none desk:h-8 desk:text-[12.5px]"
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              aria-label={show ? t.common.hide : t.common.show}
              title={show ? t.common.hide : t.common.show}
              className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-hero-fg-2 transition-colors hover:bg-hero-fg/10 hover:text-hero-fg desk:size-8"
            >
              {show ? <EyeClosed width={18} height={18} /> : <Eye width={18} height={18} />}
            </button>
            <button
              type="submit"
              disabled={!canCheck}
              className="inline-flex h-11 shrink-0 max-sm:hidden cursor-pointer items-center gap-2 rounded-full bg-hero-fg px-5 text-[14.5px] font-semibold text-hero transition-[translate,opacity] duration-150 hover:opacity-90 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-40 desk:h-8 desk:rounded-[7px] desk:px-3.5 desk:text-[12.5px]"
            >
              {kc.checking && <Spinner className="size-4" />}
              {kc.checking ? s.checking : s.check}
            </button>
          </div>
          {/* HP: kapsul terlalu sempit untuk input + tombol → tombol Cek turun, selebar layar */}
          <button
            type="submit"
            disabled={!canCheck}
            className="mt-3 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-hero-fg text-[15px] font-semibold text-hero transition-[translate,opacity] duration-150 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-40 sm:hidden"
          >
            {kc.checking && <Spinner className="size-4" />}
            {kc.checking ? s.checking : s.check}
          </button>
          {kc.error ? (
            <p id="rbx-key-err" role="alert" className="mt-2.5 flex items-start gap-1.5 pl-5 text-[13px] font-medium text-hero-fg desk:pl-3">
              <WarningTriangle width={15} height={15} className="mt-0.5 shrink-0" aria-hidden="true" /> {kc.error}
            </p>
          ) : (
            why && (
              <p id="rbx-key-why" className="mt-2.5 pl-5 text-[13px] text-hero-fg-2 desk:pl-3">
                {why}
              </p>
            )
          )}
          {res && res.missing.length > 0 && (
            <p className="mt-2.5 flex items-start gap-1.5 pl-5 text-[13px] font-medium text-hero-fg desk:pl-3">
              <WarningTriangle width={15} height={15} className="mt-0.5 shrink-0" aria-hidden="true" />
              {f(s.missing, { list: res.missing.join(", ") })}
            </p>
          )}
        </form>
      </div>

      <div className="relative mx-auto w-full max-w-[340px] max-lg:hidden desk:max-w-[220px]">
        <span aria-hidden="true" className="absolute inset-x-[6%] bottom-0 top-[16%] -z-10 rounded-t-full bg-[var(--hero-halo)]" />
        <Ill name="start" w={872} h={900} eager className={cn("hero-float w-full", conn !== "ok" && "opacity-95")} />
      </div>
    </section>
  );
}

/** Baris bagian "Akun Roblox": akun tersimpan · ingat · upload atas nama · detail key · panduan membuat key */
export function RobloxRows() {
  const dispatch = useAppDispatch();
  const r = useAppSelector((s) => s.roblox);
  const { t, f } = useT();
  const s = t.settings;
  const res = r.keyCheck;
  const typeLabel = r.creatorType === "user" ? t.upload.user : t.upload.group;

  return (
    <>
      <div className="border-b border-line/70 py-5 desk:py-3.5">
        <AccountSwitcher />
      </div>

      <SettingRow label={s.ownerTitle} hint={s.ownerHint} labelFor="rbx-owner">
        <div className="grid gap-3 sm:grid-cols-[170px_minmax(0,1fr)]">
          <Segmented
            label={t.upload.creator}
            value={r.creatorType}
            options={[
              { value: "user", label: t.upload.user },
              { value: "group", label: t.upload.group },
            ]}
            onChange={(creatorType) => dispatch(updateRoblox({ creatorType }))}
          />
          <Input
            id="rbx-owner"
            placeholder={f(t.upload.creatorId, { type: typeLabel })}
            inputMode="numeric"
            className="font-mono"
            value={r.creatorId}
            onChange={(e) => dispatch(updateRoblox({ creatorId: e.target.value.replace(/\D/g, "") }))}
          />
        </div>
        {res?.ownerId && r.creatorId !== res.ownerId && (
          <p className="mt-2 flex flex-wrap items-center gap-x-2 text-[13px] text-fg-2">
            {s.owner}: <span className="font-mono text-fg">{res.ownerId}</span>
            <button
              type="button"
              onClick={() => dispatch(updateRoblox({ creatorType: "user", creatorId: res.ownerId! }))}
              className="link-line inline-flex min-h-11 cursor-pointer items-center font-semibold text-fg desk:min-h-8"
            >
              {s.useOwner}
            </button>
          </p>
        )}
      </SettingRow>

      <SettingRow label={s.remember} hint={s.rememberHint}>
        <Switch label={<span className="sr-only">{s.remember}</span>} checked={r.remember} onChange={(remember) => dispatch(updateRoblox({ remember }))} />
      </SettingRow>

      {res && (res.scopes.length > 0 || res.missingOptional.length > 0) && (
        <SettingRow label={f(s.scopesToggle, { n: res.scopes.length })}>
          <p className="font-mono text-[12.5px] leading-relaxed text-fg-2">{res.scopes.join(" · ")}</p>
          {res.missingOptional.length > 0 && <p className="mt-1.5 text-[13px] text-warn">{f(s.missingOptional, { list: res.missingOptional.join(", ") })}</p>}
        </SettingRow>
      )}

      {/* Panduan membuat API key — dilipat; terbuka sendiri bila key masih kosong */}
      <details className="group border-b border-line/70 py-2 desk:py-1" open={!r.apiKey || undefined}>
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
          <span>
            <span className="block text-[15px] font-semibold text-fg desk:text-[13px]">{s.howTo}</span>
            <span className="block text-[13px] text-fg-3 desk:text-[12px]">{s.howToSub}</span>
          </span>
          <span className="grid size-10 shrink-0 place-items-center rounded-full border-[1.5px] border-fg text-fg transition-transform duration-200 group-open:rotate-180 desk:size-8">
            <NavArrowDown width={18} height={18} aria-hidden="true" />
          </span>
        </summary>
        <ol className="mb-5 mt-3 flex flex-col">
          {s.howToSteps.map((step, i) => (
            <li key={step} className="relative grid grid-cols-[28px_1fr] gap-3.5 pb-5 text-[15px] leading-relaxed text-fg-2 last:pb-0 desk:text-[13px]">
              {i < s.howToSteps.length - 1 && <span aria-hidden="true" className="absolute bottom-0 left-[13.5px] top-8 w-px bg-line-2" />}
              <span className="relative grid size-7 place-items-center rounded-full bg-brand text-[13px] font-bold tabular-nums text-on-brand ring-[1.5px] ring-fg">
                {i + 1}
              </span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
        <a
          href={Url.robloxCreatorDashboard}
          target="_blank"
          rel="noreferrer"
          className="mb-4 inline-flex min-h-11 items-center gap-2 rounded-full border-[1.5px] border-current px-5 text-[14px] font-semibold text-fg transition-colors hover:bg-fg hover:text-bg desk:min-h-9 desk:rounded-[8px] desk:text-[13px]"
        >
          {s.openDashboard} <OpenNewWindow width={15} height={15} aria-hidden="true" />
        </a>
      </details>
    </>
  );
}
