"use client";

import { useEffect } from "react";
import { BadgeCheck, OpenNewWindow } from "iconoir-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setAccountMeta } from "@/store/slices/robloxSlice";
import { useMeQuery, useRobloxProfileQuery } from "@/store/api/baseApi";
import { useT } from "@/hooks/useT";
import Skeleton from "@/components/ui/Skeleton";

/** Profil Roblox pemilik key untuk panel koneksi: { profil, sedang memuat, gagal, dilewati } */
export function useRobloxIdentity() {
  const r = useAppSelector((s) => s.roblox);
  const { data: me } = useMeQuery();
  // Pakai Creator ID; kalau kosong, pemilik key hasil cek
  const id = r.creatorId || (r.creatorType === "user" ? (r.keyCheck?.ownerId ?? "") : "");
  const skip = !me?.user || r.apiKey.length < 20 || !/^\d{1,20}$/.test(id);
  const { data, isFetching, isError } = useRobloxProfileQuery({ type: r.creatorType, id }, { skip });
  const p = skip ? undefined : data?.profile;

  // Nama & foto profil jadi label akun di pemilih akun (hanya bila profil cocok dengan akun aktif)
  const dispatch = useAppDispatch();
  const metaName = p && p.id === id ? p.displayName : null;
  const metaAvatar = p?.avatarUrl ?? null;
  useEffect(() => {
    if (metaName) dispatch(setAccountMeta({ name: metaName, avatarUrl: metaAvatar }));
  }, [metaName, metaAvatar, dispatch]);

  return { profile: p, loading: !skip && isFetching && !p, failed: !skip && isError && !p, skip };
}

/** Identitas di panel koneksi (warna hero): foto bulat bergaris tinta · nama · @handle / pemilik grup · lihat profil */
export default function RobloxIdentity() {
  const { t, f, lang } = useT();
  const s = t.settings;
  const { profile: p, loading, failed, skip } = useRobloxIdentity();
  if (skip) return null;
  if (loading)
    return (
      <div className="flex items-center gap-3">
        <Skeleton className="size-14 rounded-full" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
    );
  if (failed || !p) return failed ? <p className="text-[14px] font-medium text-hero-fg">{s.profileNotFound}</p> : null;

  const url = p.type === "user" ? `https://www.roblox.com/users/${p.id}/profile` : `https://www.roblox.com/communities/${p.id}`;
  const meta = [
    p.type === "user" ? `@${p.name}` : p.owner ? f(s.profileOwner, { name: p.owner }) : null,
    p.type === "user" ? s.profileUser : s.profileGroup,
    p.memberCount != null ? f(s.profileMembers, { n: p.memberCount.toLocaleString(lang) }) : null,
    p.created ? f(s.profileSince, { year: new Date(p.created).getFullYear() }) : null,
  ].filter(Boolean);

  return (
    <div className="rise flex min-w-0 items-center gap-3.5">
      <span className="relative size-14 shrink-0 overflow-hidden rounded-full bg-hero-fg/10 ring-[1.5px] ring-hero-fg desk:size-11">
        {p.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.avatarUrl} alt="" width={56} height={56} className="size-full object-cover" />
        ) : (
          <span className="grid size-full place-items-center font-display text-[20px] font-semibold">{p.displayName.slice(0, 1)}</span>
        )}
      </span>
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 text-[17px] font-semibold tracking-[-0.015em] desk:text-[14px]">
          <span className="truncate">{p.displayName}</span>
          {p.verified && <BadgeCheck width={17} height={17} className="shrink-0" aria-label="Verified" />}
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            aria-label={s.profileView}
            title={s.profileView}
            className="-my-2 grid size-9 shrink-0 place-items-center rounded-full text-hero-fg-2 transition-colors hover:bg-hero-fg/10 hover:text-hero-fg"
          >
            <OpenNewWindow width={15} height={15} />
          </a>
        </p>
        <p className="truncate text-[13px] text-hero-fg-2 desk:text-[12px]">{meta.join(" · ")}</p>
      </div>
    </div>
  );
}
