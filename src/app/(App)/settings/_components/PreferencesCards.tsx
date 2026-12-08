"use client";

import { useRouter } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { updateRoblox } from "@/store/slices/robloxSlice";
import { setLang, setTheme } from "@/store/slices/preferencesSlice";
import { useLogoutMutation, useMeQuery } from "@/store/api/baseApi";
import { useT } from "@/hooks/useT";
import { Avatar } from "@/components/shared/UserMenu";
import { switchTheme } from "@/components/shared/PrefToggles";
import { Input } from "@/components/ui/Field";
import Segmented from "@/components/ui/Segmented";
import Switch from "@/components/ui/Switch";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import LoginLinks from "@/components/shared/LoginLinks";
import { SettingRow } from "./SettingsGroup";

/** Default upload: izin · Place ID · cover Decal */
export function DefaultsRows() {
  const dispatch = useAppDispatch();
  const r = useAppSelector((s) => s.roblox);
  const { t } = useT();
  const u = t.upload;
  const permHint = r.defaultPermission === "place" ? u.permPlaceHint : r.defaultPermission === "public" ? u.permPublicHint : undefined;
  return (
    <>
      <SettingRow label={t.settings.defaultPermission} hint={permHint}>
        <Segmented
          label={t.settings.defaultPermission}
          value={r.defaultPermission}
          options={[
            { value: "none", label: u.permNone },
            { value: "place", label: u.permPlace },
            { value: "public", label: u.permPublic },
          ]}
          onChange={(defaultPermission) => dispatch(updateRoblox({ defaultPermission }))}
        />
      </SettingRow>
      <SettingRow label={u.placeId} labelFor="def-place">
        <Input
          id="def-place"
          inputMode="numeric"
          className="max-w-[320px] font-mono"
          value={r.placeId}
          onChange={(e) => dispatch(updateRoblox({ placeId: e.target.value.replace(/\D/g, "") }))}
        />
      </SettingRow>
      {/* Cover selalu otomatis tanpa teks (opsi cover asli dihapus — risiko ban PII / hak cipta) */}
      <SettingRow label={u.cover} hint={r.uploadCover ? u.coverAutoHint : u.coverHint}>
        <Switch label={<span className="sr-only">{u.cover}</span>} checked={r.uploadCover} onChange={(uploadCover) => dispatch(updateRoblox({ uploadCover }))} />
      </SettingRow>
    </>
  );
}

/** Tampilan: tema · bahasa */
export function AppearanceRows() {
  const dispatch = useAppDispatch();
  const { theme, lang } = useAppSelector((s) => s.preferences);
  const { t } = useT();
  return (
    <>
      <SettingRow label={t.settings.theme}>
        <Segmented
          label={t.settings.theme}
          value={theme}
          className="max-w-[320px]"
          options={[
            { value: "dark", label: t.nav.dark },
            { value: "light", label: t.nav.light },
          ]}
          onChange={(v) => {
            switchTheme(v);
            dispatch(setTheme(v));
          }}
        />
      </SettingRow>
      <SettingRow label={t.settings.language}>
        <Segmented
          label={t.settings.language}
          value={lang}
          className="max-w-[320px]"
          options={[
            { value: "id", label: "Indonesia" },
            { value: "en", label: "English" },
          ]}
          onChange={(v) => dispatch(setLang(v))}
        />
      </SettingRow>
    </>
  );
}

/** Akun ARRR (Discord): siapa yang masuk + keluar, atau ajakan masuk */
export function AccountRows() {
  const { data, isLoading } = useMeQuery();
  const [logout, { isLoading: leaving }] = useLogoutMutation();
  const router = useRouter();
  const { t } = useT();
  const u = data?.user;
  return (
    <div className="border-b border-line/70 py-5 desk:py-3.5">
      {isLoading ? (
        <Skeleton className="h-12 w-full" />
      ) : u ? (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3.5">
            <Avatar src={u.avatarUrl} name={u.displayName} size={48} />
            <div className="min-w-0">
              <p className="text-[12.5px] text-fg-3">{t.settings.loggedAs}</p>
              <p className="truncate text-[16px] font-semibold desk:text-[14px]">
                {u.displayName} <span className="font-normal text-fg-3">@{u.username}</span>
              </p>
            </div>
          </div>
          <Button
            variant="danger"
            loading={leaving}
            onClick={async () => {
              await logout();
              router.push("/");
            }}
          >
            {t.nav.logout}
          </Button>
        </div>
      ) : (
        <div className="flex flex-col items-start gap-4">
          <p className="text-[15px] leading-relaxed text-fg-2">{t.settings.guestAccount}</p>
          <LoginLinks next="/settings" />
        </div>
      )}
    </div>
  );
}
