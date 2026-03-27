"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useParallelPlay } from "@/components/providers/app-provider";
import { ScreenLoader } from "@/components/ui/primitives";

export function BootRedirect() {
  const router = useRouter();
  const { hydrated, profile } = useParallelPlay();

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    router.replace(profile ? "/home" : "/onboarding");
  }, [hydrated, profile, router]);

  return <ScreenLoader label="Setting the mood for tonight’s tiny ritual..." />;
}
