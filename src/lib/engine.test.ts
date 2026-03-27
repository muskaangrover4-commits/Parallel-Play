import { describe, expect, it } from "vitest";

import {
  buildOnboardingCustomPromptWindow,
  buildWeeklyRecap,
  createCustomPromptDefinition,
  createProfile,
  createSeededState,
  generateDailyPromptSet,
  getPromptById,
  getStats,
} from "@/lib/engine";

describe("daily prompt generation", () => {
  it("always returns one visual, one playful, and one deeper prompt", () => {
    const { instances } = generateDailyPromptSet("2026-03-23", "balanced");
    const prompts = instances.map((instance) => getPromptById(instance.promptId));

    expect(prompts).toHaveLength(3);
    expect(prompts[0]?.bucket).toBe("visual");
    expect(prompts[1]?.bucket).toBe("playful");
    expect(prompts[2]?.bucket).toBe("deeper");
  });
});

describe("seeded demo state", () => {
  it("creates recap-ready history with reveals and streaks", () => {
    const profile = createProfile({
      selfName: "Muskaan",
      partnerName: "Ari",
      selfTimezone: "Asia/Kolkata",
      partnerTimezone: "America/New_York",
      vibe: "balanced",
    });
    const state = createSeededState(profile);
    const stats = getStats(state);
    const recap = buildWeeklyRecap(state);

    expect(Object.keys(state.dailySets).length).toBeGreaterThanOrEqual(6);
    expect(stats.totalReveals).toBeGreaterThan(0);
    expect(stats.sharedDayCount).toBeGreaterThan(0);
    expect(recap.totalCompletedPrompts).toBeGreaterThan(0);
    expect(recap.funniest.instanceId).toBeTruthy();
  });
});

describe("custom prompts", () => {
  it("prefers an eligible custom prompt in the matching slot", () => {
    const customPrompt = createCustomPromptDefinition({
      text: "Show me the exact snack you would force me to try.",
      category: "Show Me",
      createdBy: "self",
      source: "suggestion",
      availableFromDayKey: "2026-03-24",
    });

    const { instances } = generateDailyPromptSet("2026-03-24", "balanced", {
      customPrompts: {
        [customPrompt.id]: customPrompt,
      },
      promptInstances: {},
    });

    expect(instances[0]?.promptId).toBe(customPrompt.id);
  });

  it("keeps onboarding custom prompts inside the first two weeks window", () => {
    const window = buildOnboardingCustomPromptWindow("2026-03-24");

    expect(window.availableFromDayKey).toBe("2026-03-24");
    expect(window.expiresAfterDayKey).toBe("2026-04-06");
  });
});
