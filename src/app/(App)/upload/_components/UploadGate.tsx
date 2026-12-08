"use client";

import { useT } from "@/hooks/useT";
import LoginInvite from "@/components/roblox/LoginInvite";
import UploadScreen from "./UploadScreen";

/** Upload audio khusus member (login Discord) — upload Roblox & Riwayat terikat ke akun */
export default function UploadGate() {
  const { t } = useT();
  const U = t.fileUpload;
  return (
    <LoginInvite
      eyebrow={U.eyebrow}
      title={U.title}
      loginTitle={U.loginTitle}
      loginSub={U.loginSub}
      steps={U.loginSteps}
      next="/upload"
      ill={{ name: "cta", w: 918, h: 754 }}
    >
      <UploadScreen />
    </LoginInvite>
  );
}
