"use client";

import { useT } from "@/hooks/useT";
import LoginInvite from "@/components/roblox/LoginInvite";
import SpoofScreen from "./SpoofScreen";

/** Spoof khusus member (login Discord) — riwayat spoof & file terikat ke akun */
export default function SpoofGate() {
  const { t } = useT();
  const S = t.spoof;
  return (
    <LoginInvite
      eyebrow={S.eyebrow}
      title={S.title}
      loginTitle={S.loginTitle}
      loginSub={S.loginSub}
      steps={S.loginSteps}
      next="/spoof"
      ill={{ name: "smart", w: 1099, h: 827 }}
    >
      <SpoofScreen />
    </LoginInvite>
  );
}
