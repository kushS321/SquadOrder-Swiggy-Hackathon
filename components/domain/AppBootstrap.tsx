"use client";

import { Suspense, useEffect, type ReactNode } from "react";
import { useSquadStore } from "@/lib/store/useSquadStore";
import { MotionWrapper } from "@/components/ui/MotionWrapper";
import { ToastStack } from "@/components/ui/Toast";
import { DemoControls } from "@/components/domain/DemoControls";

export function AppBootstrap({ children }: { children: ReactNode }) {
  const init = useSquadStore((s) => s.init);

  useEffect(() => {
    void init();
  }, [init]);

  return (
    <MotionWrapper>
      <ToastStack />
      {children}
      <Suspense fallback={null}>
        <DemoControls />
      </Suspense>
    </MotionWrapper>
  );
}
