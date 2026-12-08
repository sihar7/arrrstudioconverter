"use client";

import { Megaphone, Xmark } from "iconoir-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { dismissNewsNotice, setNewsDialog } from "@/store/slices/toastSlice";
import { CHANGELOG } from "@/lib/changelog";
import { markNewsSeen } from "@/components/shared/WhatsNew";
import Button from "@/components/ui/Button";
import { useT } from "@/hooks/useT";

/** Kartu "Apa yang baru" di deck toast — tetap tampil sampai dipilih; ditutup/dibuka = tandai sudah dilihat */
export default function NewsNotice() {
  const dispatch = useAppDispatch();
  const { t, lang } = useT();
  const u = t.update;
  const news = useAppSelector((s) => s.toast.news);
  const entry = news ? CHANGELOG.find((e) => e.id === news.id) : undefined;
  if (!news || !entry) return null;

  const close = () => {
    markNewsSeen(entry.id);
    dispatch(dismissNewsNotice());
  };
  const view = () => {
    close();
    dispatch(setNewsDialog(true));
  };

  return (
    <div
      role="status"
      className="toast-paper"
    >
      <div className="flex items-start gap-3 py-3 pl-4 pr-12">
        <span aria-hidden="true" className="ink-dot grid size-10 shrink-0 place-items-center rounded-full">
          <Megaphone width={19} height={19} strokeWidth={1.9} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-semibold text-brand-deep">{u.newsTitle}</p>
          <p className="mt-0.5 text-[14px] font-semibold leading-snug">{entry.text[lang].title}</p>
          <div className="mt-3 flex items-center gap-2">
            <Button size="sm" variant="primary" onClick={view}>
              {u.newsView}
            </Button>
            <Button size="sm" variant="subtle" onClick={close}>
              {u.later}
            </Button>
          </div>
        </div>
      </div>
      <button
        type="button"
        aria-label={t.common.close}
        onClick={close}
        className="absolute right-1 top-1 grid size-11 cursor-pointer place-items-center rounded-full text-fg-3 transition-colors hover:bg-raised hover:text-fg"
      >
        <Xmark width={16} height={16} />
      </button>
    </div>
  );
}
