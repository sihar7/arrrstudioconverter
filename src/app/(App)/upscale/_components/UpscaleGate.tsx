"use client";

import { useT } from "@/hooks/useT";
import ToolGate from "@/components/imagetools/ToolGate";
import UpscaleScreen from "./UpscaleScreen";

export default function UpscaleGate() {
  const { t } = useT();
  const g = t.imgtools;
  return (
    <ToolGate eyebrow={g.eyebrow} title={t.upscale.title} sub={t.upscale.sub} loginTitle={g.loginTitle} loginSub={g.loginSub} next="/upscale">
      <UpscaleScreen />
    </ToolGate>
  );
}
