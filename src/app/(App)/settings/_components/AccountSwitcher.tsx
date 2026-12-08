"use client";

import { Plus, Trash } from "iconoir-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { addAccount, removeAccount, MAX_ACCOUNTS } from "@/store/slices/robloxSlice";
import { useT } from "@/hooks/useT";
import { useConfirm } from "@/hooks/useConfirm";
import { cn } from "@/lib/utils";
import { AccountAvatar, useAccountLabel, useSwitchAccount } from "@/components/shared/RobloxAccounts";

/**
 * Akun Roblox tersimpan sebagai daftar (bukan deret chip): klik baris = pakai akun itu
 * (API key, Owner, Place ID ikut berganti). Akun tanpa key ditandai dengan teks, bukan titik warna saja.
 */
export default function AccountSwitcher() {
  const dispatch = useAppDispatch();
  const { accounts, activeAccountId } = useAppSelector((s) => s.roblox);
  const { t, f } = useT();
  const s = t.settings;
  const label = useAccountLabel();
  const pick = useSwitchAccount();
  const [confirm, confirmDialog] = useConfirm();
  const active = accounts.find((a) => a.id === activeAccountId);
  const canRemove = !!active && (accounts.length > 1 || !!active.apiKey || !!active.creatorId);

  const onRemove = async () => {
    if (!active) return;
    const ok = await confirm(f(s.removeAccountConfirm, { name: label(active) }), { title: s.removeAccountTitle, confirmLabel: t.common.delete });
    if (ok) dispatch(removeAccount(active.id));
  };

  return (
    <div className="grid gap-3 md:grid-cols-[minmax(0,240px)_minmax(0,1fr)] md:gap-8 desk:md:grid-cols-[200px_minmax(0,1fr)]">
      <div>
        <h3 id="rbx-accounts" className="text-[15px] font-semibold text-fg desk:text-[13px]">
          {s.manageAccounts} <span className="font-mono text-[13px] font-normal text-fg-3">{accounts.length}/{MAX_ACCOUNTS}</span>
        </h3>
        <p className="mt-1 text-[13px] leading-relaxed text-fg-3 desk:text-[12px]">{s.accountsHint}</p>
      </div>

      <div className="min-w-0">
        <div role="radiogroup" aria-labelledby="rbx-accounts" className="flex flex-col">
          {accounts.map((a) => {
            const on = a.id === activeAccountId;
            const name = label(a);
            return (
              <button
                key={a.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => !on && pick(a.id)}
                className={cn(
                  "group flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-[10px] px-2.5 py-2 text-left transition-colors duration-150 desk:min-h-11 desk:rounded-[8px]",
                  on ? "bg-brand-soft" : "hover:bg-hover",
                )}
              >
                <AccountAvatar acc={a} label={name} size={36} />
                <span className="min-w-0 flex-1">
                  <span className={cn("block truncate text-[15px] desk:text-[13px]", on ? "font-semibold text-fg" : "font-medium text-fg-2 group-hover:text-fg")}>{name}</span>
                  <span className={cn("block text-[12.5px] desk:text-[11.5px]", a.apiKey ? "text-fg-3" : "text-warn")}>
                    {a.apiKey ? s.keySaved : s.keyMissing}
                  </span>
                </span>
                {/* Penanda pilihan: radio bundar (aktif = amber bergaris tinta) */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "grid size-5 shrink-0 place-items-center rounded-full ring-[1.5px] transition-colors",
                    on ? "bg-brand ring-fg" : "ring-line-2 group-hover:ring-fg-3",
                  )}
                >
                  {on && <span className="size-1.5 rounded-full bg-fg" />}
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {accounts.length < MAX_ACCOUNTS && (
            <button
              type="button"
              onClick={() => dispatch(addAccount())}
              className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-dashed border-line-2 px-4 text-[14px] font-semibold text-fg-2 transition-colors hover:border-fg hover:text-fg active:translate-y-px desk:h-8 desk:rounded-[8px] desk:text-[12.5px]"
            >
              <Plus width={16} height={16} aria-hidden="true" /> {s.addAccount}
            </button>
          )}
          {canRemove && (
            <button
              type="button"
              onClick={onRemove}
              className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[14px] font-medium text-fg-3 transition-colors hover:bg-err/10 hover:text-err desk:h-8 desk:rounded-[8px] desk:text-[12.5px]"
            >
              <Trash width={15} height={15} aria-hidden="true" /> {s.removeAccount}
            </button>
          )}
        </div>
      </div>
      {confirmDialog}
    </div>
  );
}
