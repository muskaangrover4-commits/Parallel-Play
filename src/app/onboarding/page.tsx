import { Suspense } from "react";

import { ScreenLoader } from "@/components/ui/primitives";
import { OnboardingScreen } from "@/components/screens/onboarding-screen";

export default function OnboardingPage() {
  return (
    <Suspense fallback={<ScreenLoader label="Setting the mood for your onboarding..." />}>
      <OnboardingScreen />
    </Suspense>
  );
}
