"use client";

import type { ReactNode } from "react";
import { useMeQuery } from "@/store/api/baseApi";
import PageHeader from "@/components/shared/PageHeader";
import PageLoader from "@/components/shared/PageLoader";
import CardBox from "@/components/shared/CardBox";
import LoginLinks from "@/components/shared/LoginLinks";
import { Ill } from "./Fold";

/**
 * Gerbang member untuk alat gambar & Skybox: konten baru di-mount setelah login terkonfirmasi
 * (WebGL / model AI dibuat sekali). Belum login = lembar ajakan masuk dengan ilustrasi, bukan ikon di ubin.
 */
export default function ToolGate({
  eyebrow,
  title,
  sub,
  loginTitle,
  loginSub,
  next,
  children,
}: {
  eyebrow: string;
  title: string;
  sub: string;
  loginTitle: string;
  loginSub: string;
  next: string;
  children: ReactNode;
}) {
  const { data: me, isLoading } = useMeQuery();

  if (isLoading) return <PageLoader />;
  if (me?.user) return <>{children}</>;

  return (
    <div className="flex flex-col">
      <PageHeader eyebrow={eyebrow} title={title} sub={sub} />
      <CardBox className="overflow-hidden">
        <div className="grid items-center gap-8 px-6 py-10 sm:px-10 md:grid-cols-[minmax(0,1fr)_minmax(0,340px)] md:gap-12 desk:px-6 desk:py-7">
          <div className="max-w-md">
            <h2 className="font-display text-[26px] font-medium leading-[1.15] tracking-[-0.03em] text-fg sm:text-[30px] desk:text-[20px]">{loginTitle}</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-fg-2 desk:text-[13px]">{loginSub}</p>
            <div className="mt-7 desk:mt-5">
              <LoginLinks next={next} />
            </div>
          </div>
          <Ill name="smart" w={1099} h={827} className="mx-auto w-full max-w-[340px] max-md:max-w-[260px]" />
        </div>
      </CardBox>
    </div>
  );
}
