"use client";

import { useT } from "@/hooks/useT";
import ToolGate from "@/components/imagetools/ToolGate";
import RemoveBgScreen from "./RemoveBgScreen";

export default function RemoveBgGate() {
  const { t } = useT();
  const g = t.imgtools;
  return (
    <ToolGate eyebrow={g.eyebrow} title={t.rmbg.title} sub={t.rmbg.sub} loginTitle={g.loginTitle} loginSub={g.loginSub} next="/remove-bg">
      <RemoveBgScreen />
    </ToolGate>
  );
}
