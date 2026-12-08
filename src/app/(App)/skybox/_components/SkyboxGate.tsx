"use client";

import { useT } from "@/hooks/useT";
import ToolGate from "@/components/imagetools/ToolGate";
import SkyboxScreen from "./SkyboxScreen";

/** Skybox khusus member (login Discord). SkyboxScreen baru di-mount setelah login → canvas & WebGL dibuat sekali. */
export default function SkyboxGate() {
  const { t } = useT();
  const s = t.skybox;
  return (
    <ToolGate eyebrow={s.eyebrow} title={s.title} sub={s.sub} loginTitle={s.loginTitle} loginSub={s.loginSub} next="/skybox">
      <SkyboxScreen />
    </ToolGate>
  );
}
