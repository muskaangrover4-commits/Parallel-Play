import {
  addDays,
  eachDayOfInterval,
  formatISO,
  isBefore,
  parseISO,
  subDays,
} from "date-fns";

import { getCategoryMeta, PROMPT_BY_ID, PROMPT_LIBRARY } from "@/lib/prompts";
import type {
  AppState,
  BadgeDefinition,
  CoupleProfile,
  CustomPromptDefinition,
  CustomPromptDraftInput,
  DailyPromptSet,
  PersonaId,
  PromptBucket,
  PromptCardStatus,
  PromptCategory,
  PromptDefinition,
  PromptInstance,
  PromptResponse,
  ThemeMode,
  VibePreference,
  WeeklyHighlight,
  WeeklyRecap,
} from "@/lib/types";
import { cleanWords, otherPersona, seededScore, sum } from "@/lib/utils";

export const APP_STORAGE_KEY = "parallel-play/state";
export const APP_STATE_VERSION = 1;

const VISUAL_CATEGORIES: PromptCategory[] = ["Show Me"];
const PLAYFUL_CATEGORIES: PromptCategory[] = [
  "Rate This",
  "Red Flag / Green Flag",
  "Side Quest",
  "Delulu Court",
  "Would You Still Like Me If",
  "Tiny Fights",
  "Main Character Energy",
];
const DEEPER_CATEGORIES: PromptCategory[] = [
  "Soft Hours",
  "Guess Me",
  "Couple Lore",
];

const VIBE_CATEGORY_WEIGHTS: Record<
  VibePreference,
  Partial<Record<PromptCategory, number>>
> = {
  "mostly-goofy": {
    "Rate This": 1.45,
    "Red Flag / Green Flag": 1.35,
    "Side Quest": 1.55,
    "Delulu Court": 1.45,
    "Would You Still Like Me If": 1.25,
    "Tiny Fights": 1.3,
    "Main Character Energy": 1.3,
    "Soft Hours": 0.7,
    "Guess Me": 0.95,
    "Couple Lore": 0.9,
  },
  balanced: {
    "Rate This": 1.15,
    "Red Flag / Green Flag": 1.1,
    "Side Quest": 1.15,
    "Delulu Court": 1.05,
    "Would You Still Like Me If": 1.0,
    "Tiny Fights": 1.0,
    "Main Character Energy": 1.0,
    "Soft Hours": 1.1,
    "Guess Me": 1.0,
    "Couple Lore": 1.0,
  },
  "mostly-deeper": {
    "Rate This": 0.8,
    "Red Flag / Green Flag": 0.9,
    "Side Quest": 0.85,
    "Delulu Court": 0.85,
    "Would You Still Like Me If": 0.95,
    "Tiny Fights": 0.8,
    "Main Character Energy": 0.85,
    "Soft Hours": 1.5,
    "Guess Me": 1.35,
    "Couple Lore": 1.35,
  },
};

const VERDICT_LABELS = {
  aligned: [
    "same wavelength",
    "suspiciously cute",
    "cinema",
    "elite behavior",
  ],
  playful: [
    "romantically chaotic",
    "emotionally dangerous duo",
    "Michelin-level nonsense",
    "this should be studied",
  ],
  divergent: [
    "not aligned but deeply in love",
    "one of you is clearly more stable",
    "flag on the play",
    "you two are not on the same planet",
  ],
};

const BADGES: BadgeDefinition[] = [
  {
    id: "timezone-warrior",
    name: "Timezone Warrior",
    description: "Shared three ritual days despite the clock drama.",
    accent: "from-rose-300/70 to-orange-200/60",
  },
  {
    id: "golden-retriever-responder",
    name: "Golden Retriever Responder",
    description: "Answered six prompts without ghosting the bit.",
    accent: "from-amber-300/70 to-orange-300/50",
  },
  {
    id: "emotionally-available-ish",
    name: "Emotionally Available-ish",
    description: "Unlocked three softer reveals in one week.",
    accent: "from-violet-300/60 to-pink-300/40",
  },
  {
    id: "photo-dump-demon",
    name: "Photo Dump Demon",
    description: "Dropped four photo answers like evidence.",
    accent: "from-sky-300/70 to-cyan-300/40",
  },
  {
    id: "red-flag-analyst",
    name: "Red Flag Analyst",
    description: "Completed three slightly incriminating prompts.",
    accent: "from-pink-300/70 to-rose-300/40",
  },
  {
    id: "little-miss-overexplains",
    name: "Little Miss Overexplains",
    description: "Submitted five responses over 120 characters.",
    accent: "from-fuchsia-300/60 to-red-300/30",
  },
  {
    id: "soft-launch-survivor",
    name: "Soft Launch Survivor",
    description: "Held a three-day streak without turning this into homework.",
    accent: "from-stone-200/80 to-rose-200/50",
  },
  {
    id: "michelin-menace",
    name: "Michelin Menace",
    description: "Logged three delightfully unserious food opinions.",
    accent: "from-yellow-300/70 to-lime-300/40",
  },
];

function getCategoryWeight(vibe: VibePreference, category: PromptCategory) {
  return VIBE_CATEGORY_WEIGHTS[vibe][category] ?? 1;
}

function choosePrompt(
  prompts: PromptDefinition[],
  dayKey: string,
  slot: number,
  vibe: VibePreference,
) {
  return [...prompts]
    .sort((left, right) => {
      const leftScore =
        seededScore(`${dayKey}:${slot}`, left.id) / getCategoryWeight(vibe, left.category);
      const rightScore =
        seededScore(`${dayKey}:${slot}`, right.id) /
        getCategoryWeight(vibe, right.category);

      return leftScore - rightScore;
    })[0];
}

function getPromptPool(categories: PromptCategory[], bucket: PromptBucket) {
  return PROMPT_LIBRARY.filter(
    (prompt) => categories.includes(prompt.category) && prompt.bucket === bucket,
  );
}

function makeInstance(
  dayKey: string,
  slot: 1 | 2 | 3,
  promptId: string,
): PromptInstance {
  return {
    id: `${dayKey}:${slot}:${promptId}`,
    dayKey,
    slot,
    promptId,
    createdAt: new Date().toISOString(),
    verdictLabel: null,
    reactions: {},
  };
}

export function getTodayDayKey(date = new Date()) {
  return formatISO(date, { representation: "date" });
}

export function createEmptyState(profile: CoupleProfile | null = null): AppState {
  return {
    version: APP_STATE_VERSION,
    profile,
    dailySets: {},
    promptInstances: {},
    responses: {},
    customPrompts: {},
  };
}

function getUsedPromptIds(state: Pick<AppState, "promptInstances">) {
  return new Set(Object.values(state.promptInstances).map((instance) => instance.promptId));
}

function isCustomPromptEligible(prompt: CustomPromptDefinition, dayKey: string) {
  if (prompt.availableFromDayKey > dayKey) {
    return false;
  }

  if (prompt.expiresAfterDayKey && prompt.expiresAfterDayKey < dayKey) {
    return false;
  }

  return true;
}

function choosePromptForSlot(
  state: Pick<AppState, "customPrompts" | "promptInstances">,
  dayKey: string,
  slot: 1 | 2 | 3,
  vibe: VibePreference,
  categories: PromptCategory[],
  bucket: PromptBucket,
) {
  const usedPromptIds = getUsedPromptIds(state);
  const customPool = Object.values(state.customPrompts).filter(
    (prompt) =>
      prompt.bucket === bucket &&
      categories.includes(prompt.category) &&
      isCustomPromptEligible(prompt, dayKey) &&
      !usedPromptIds.has(prompt.id),
  );

  if (customPool.length) {
    return choosePrompt(customPool, `${dayKey}:custom`, slot, vibe);
  }

  return choosePrompt(getPromptPool(categories, bucket), dayKey, slot, vibe);
}

export function generateDailyPromptSet(
  dayKey: string,
  vibe: VibePreference,
  state?: Pick<AppState, "customPrompts" | "promptInstances">,
) {
  const generationState = state ?? {
    customPrompts: {},
    promptInstances: {},
  };
  const visualPrompt = choosePromptForSlot(
    generationState,
    dayKey,
    1,
    vibe,
    VISUAL_CATEGORIES,
    "visual",
  );
  const playfulPrompt = choosePromptForSlot(
    generationState,
    dayKey,
    2,
    vibe,
    PLAYFUL_CATEGORIES,
    "playful",
  );
  const deeperPrompt = choosePromptForSlot(
    generationState,
    dayKey,
    3,
    vibe,
    DEEPER_CATEGORIES,
    "deeper",
  );

  const instances = [
    makeInstance(dayKey, 1, visualPrompt.id),
    makeInstance(dayKey, 2, playfulPrompt.id),
    makeInstance(dayKey, 3, deeperPrompt.id),
  ];

  const dailySet: DailyPromptSet = {
    dayKey,
    promptInstanceIds: instances.map((instance) => instance.id),
    createdAt: new Date().toISOString(),
  };

  return { dailySet, instances };
}

export function ensureDayExists(state: AppState, dayKey: string) {
  if (!state.profile || state.dailySets[dayKey]) {
    return state;
  }

  const { dailySet, instances } = generateDailyPromptSet(dayKey, state.profile.vibe, state);

  return {
    ...state,
    dailySets: {
      ...state.dailySets,
      [dayKey]: dailySet,
    },
    promptInstances: {
      ...state.promptInstances,
      ...Object.fromEntries(instances.map((instance) => [instance.id, instance])),
    },
  };
}

function createResponseText(
  prompt: PromptDefinition,
  personaId: PersonaId,
  seed: string,
) {
  const byCategory: Partial<Record<PromptCategory, string[]>> = {
    "Show Me": [
      "A badly lit corner store snack shelf that somehow felt like you.",
      "My train window and the ridiculous sky doing too much.",
      "The most suspicious little pastry. Deeply your energy.",
    ],
    "Rate This": [
      "8.4/10. Gorgeous concept, poor emotional regulation.",
      "6.5/10. Strong start, weak third act.",
      "9/10. I was unstable but stylish about it.",
    ],
    "Guess Me": [
      "I’m guessing you needed water, a hug, and one less email.",
      "This feels like a lavender day with low battery behavior.",
      "You handled it elegantly enough to post about later.",
    ],
    "Red Flag / Green Flag": [
      "Green flag: I ate before becoming dramatic. Red flag: barely.",
      "I made one responsible choice and immediately became insufferable.",
      "I called it self-care but honestly it was avoidance with branding.",
    ],
    "Soft Hours": [
      "The quietest part of today was making tea and wishing you were already in the room.",
      "I needed ten slower minutes and your face somewhere nearby.",
      "A tiny good thing: I laughed at something dumb and wanted to hand it to you.",
    ],
    "Side Quest": [
      "Completed with deeply questionable excellence. Evidence available on request.",
      "I found something with lore and I’m emotionally attached now.",
      "The side quest was minor. My commitment to the bit was not.",
    ],
    "Delulu Court": [
      "In my defense, the plan only looked bad because reality was being negative.",
      "I had zero evidence and still felt spiritually correct.",
      "Objectively flimsy logic. Emotionally airtight case.",
    ],
    "Would You Still Like Me If": [
      "Please note that my unreasonable opinion is also my love language.",
      "Counterpoint: the bad decision was funny, so it was morally useful.",
      "I’m not saying I’m right, I’m saying I’d look great defending it.",
    ],
    "Tiny Fights": [
      "Sleep is morally superior, but fries are making an aggressive case.",
      "Aesthetics won, comfort is filing an appeal.",
      "Your meal would concern me, but with affection.",
    ],
    "Couple Lore": [
      "Today joins our archive as the episode where I missed you over something extremely mundane.",
      "This is definitely one of those details only future us will find devastatingly funny.",
      "The caption is probably just: survived, flirted, carried on.",
    ],
    "Main Character Energy": [
      "Opening line: she entered the chat already slightly over it.",
      "This one had indie soundtrack lighting and a suspiciously good hair day.",
      "Genre: romantic comedy with a soft disaster subplot.",
    ],
  };

  const options = byCategory[prompt.category] ?? [
    "Tiny response. Huge feelings. Very on brand.",
  ];
  const index = Math.floor(seededScore(seed, `${prompt.id}:${personaId}`) * options.length);

  return options[index] ?? options[0];
}

function createMockResponse(
  prompt: PromptDefinition,
  personaId: PersonaId,
  seed: string,
): PromptResponse {
  return {
    personaId,
    responseType: "text",
    text: createResponseText(prompt, personaId, seed),
    createdAt: new Date().toISOString(),
  };
}

function attachResponse(
  state: AppState,
  instanceId: string,
  personaId: PersonaId,
  response: PromptResponse,
) {
  const existing = state.responses[instanceId] ?? {};
  const nextResponses = {
    ...existing,
    [personaId]: response,
  };
  const selfResponse = nextResponses.self;
  const partnerResponse = nextResponses.partner;
  const nextInstance = state.promptInstances[instanceId];

  return {
    ...state,
    responses: {
      ...state.responses,
      [instanceId]: nextResponses,
    },
    promptInstances: {
      ...state.promptInstances,
      [instanceId]: {
        ...nextInstance,
        verdictLabel:
          selfResponse && partnerResponse
            ? buildVerdictLabel(
                nextInstance,
                selfResponse,
                partnerResponse,
                getPromptDefinition(state, nextInstance.promptId),
              )
            : nextInstance.verdictLabel,
      },
    },
  };
}

export function createSeededState(
  profile: CoupleProfile,
  customPrompts: CustomPromptDefinition[] = [],
) {
  let state = {
    ...createEmptyState(profile),
    customPrompts: Object.fromEntries(customPrompts.map((prompt) => [prompt.id, prompt])),
  };
  const today = new Date();

  for (let daysAgo = 5; daysAgo >= 1; daysAgo -= 1) {
    const dayKey = getTodayDayKey(subDays(today, daysAgo));
    state = ensureDayExists(state, dayKey);

    const promptIds = state.dailySets[dayKey]?.promptInstanceIds ?? [];

    for (const instanceId of promptIds) {
      const instance = state.promptInstances[instanceId];
      const prompt = getPromptDefinition(state, instance.promptId);
      state = attachResponse(
        state,
        instanceId,
        "self",
        createMockResponse(prompt, "self", `${dayKey}:self`),
      );
      state = attachResponse(
        state,
        instanceId,
        "partner",
        createMockResponse(prompt, "partner", `${dayKey}:partner`),
      );
    }
  }

  const todayKey = getTodayDayKey(today);
  state = ensureDayExists(state, todayKey);

  const todayIds = state.dailySets[todayKey]?.promptInstanceIds ?? [];
  const playfulTodayId = todayIds[1];

  if (playfulTodayId) {
    const prompt = getPromptDefinition(
      state,
      state.promptInstances[playfulTodayId].promptId,
    );

    state = attachResponse(
      state,
      playfulTodayId,
      "partner",
      createMockResponse(prompt, "partner", `${todayKey}:partner:tease`),
    );
  }

  return state;
}

export function getPromptDefinition(state: AppState, promptId: string) {
  return state.customPrompts[promptId] ?? PROMPT_BY_ID[promptId] ?? null;
}

export function getResponsePair(state: AppState, instanceId: string) {
  const responsePair = state.responses[instanceId] ?? {};

  return {
    self: responsePair.self ?? null,
    partner: responsePair.partner ?? null,
  };
}

export function getPromptStatus(
  state: AppState,
  instanceId: string,
  activePersonaId: PersonaId,
): PromptCardStatus {
  const pair = getResponsePair(state, instanceId);
  const mine = pair[activePersonaId];
  const theirs = pair[otherPersona(activePersonaId)];

  if (mine && theirs) {
    return "ready";
  }

  if (mine) {
    return "waiting";
  }

  if (theirs) {
    return "your-turn";
  }

  return "open";
}

function extractRating(text: string) {
  const match = text.match(/(\d+(?:\.\d+)?)/);

  return match ? Number(match[1]) : null;
}

function similarityScore(left: PromptResponse, right: PromptResponse) {
  let score = 0;

  if (left.responseType === right.responseType) {
    score += 1.2;
  }

  const leftText = left.text ?? "";
  const rightText = right.text ?? "";
  const leftWords = new Set(cleanWords(leftText));
  const rightWords = new Set(cleanWords(rightText));
  const sharedWords = [...leftWords].filter((word) => rightWords.has(word)).length;
  score += Math.min(sharedWords, 3) * 0.8;

  const leftRating = extractRating(leftText);
  const rightRating = extractRating(rightText);
  if (leftRating !== null && rightRating !== null) {
    score += Math.max(0, 1.4 - Math.abs(leftRating - rightRating) / 5);
  }

  const lengthDelta = Math.abs(leftText.length - rightText.length);
  score += Math.max(0, 1 - lengthDelta / 120);

  return score;
}

function chooseLabel(pool: string[], seed: string) {
  const index = Math.floor(seededScore(seed, "verdict") * pool.length);

  return pool[index] ?? pool[0];
}

export function buildVerdictLabel(
  instance: PromptInstance,
  selfResponse: PromptResponse,
  partnerResponse: PromptResponse,
  prompt?: PromptDefinition | null,
) {
  const resolvedPrompt = prompt ?? PROMPT_BY_ID[instance.promptId];
  const score = similarityScore(selfResponse, partnerResponse);

  if (score >= 2.8) {
    return chooseLabel(VERDICT_LABELS.aligned, instance.id);
  }

  if (resolvedPrompt.bucket === "playful" || score <= 1.3) {
    return chooseLabel(VERDICT_LABELS.playful, instance.id);
  }

  return chooseLabel(VERDICT_LABELS.divergent, instance.id);
}

function getSortedDayKeys(state: AppState) {
  return Object.keys(state.dailySets).sort();
}

function isInstanceRevealed(state: AppState, instanceId: string) {
  const pair = getResponsePair(state, instanceId);
  return Boolean(pair.self && pair.partner);
}

function isDayComplete(state: AppState, dayKey: string) {
  const set = state.dailySets[dayKey];
  return Boolean(
    set &&
      set.promptInstanceIds.length === 3 &&
      set.promptInstanceIds.every((instanceId) => isInstanceRevealed(state, instanceId)),
  );
}

export function getSharedDayCount(state: AppState) {
  return getSortedDayKeys(state).filter((dayKey) => isDayComplete(state, dayKey)).length;
}

export function getTotalReveals(state: AppState) {
  return Object.keys(state.promptInstances).filter((instanceId) =>
    isInstanceRevealed(state, instanceId),
  ).length;
}

export function getCurrentStreak(state: AppState, referenceDayKey = getTodayDayKey()) {
  const completed = getSortedDayKeys(state).filter((dayKey) => isDayComplete(state, dayKey));

  if (!completed.length) {
    return 0;
  }

  let cursor = completed[completed.length - 1];
  const reference = parseISO(`${referenceDayKey}T00:00:00.000Z`);
  const cursorDate = parseISO(`${cursor}T00:00:00.000Z`);

  if (isBefore(reference, cursorDate)) {
    return 0;
  }

  let streak = 0;

  while (completed.includes(cursor)) {
    streak += 1;
    cursor = getTodayDayKey(subDays(parseISO(`${cursor}T00:00:00.000Z`), 1));
  }

  return streak;
}

export function getEarnedBadgeIds(state: AppState) {
  const completedDays = getSharedDayCount(state);
  const totalResponses = Object.values(state.responses).flatMap((pair) =>
    Object.values(pair).filter(Boolean),
  );
  const deeperReveals = Object.values(state.promptInstances).filter((instance) => {
    const prompt = getPromptDefinition(state, instance.promptId);
    return prompt.bucket === "deeper" && isInstanceRevealed(state, instance.id);
  }).length;
  const photoResponses = totalResponses.filter(
    (response) => response?.responseType === "photo",
  ).length;
  const redFlagPrompts = Object.values(state.promptInstances).filter((instance) => {
    const prompt = getPromptDefinition(state, instance.promptId);
    return (
      prompt.category === "Red Flag / Green Flag" && isInstanceRevealed(state, instance.id)
    );
  }).length;
  const overExplainResponses = totalResponses.filter(
    (response) => (response?.text?.length ?? 0) > 120,
  ).length;
  const rateThisPrompts = Object.values(state.promptInstances).filter((instance) => {
    const prompt = getPromptDefinition(state, instance.promptId);
    return prompt.category === "Rate This" && isInstanceRevealed(state, instance.id);
  }).length;

  return BADGES.filter((badge) => {
    switch (badge.id) {
      case "timezone-warrior":
        return completedDays >= 3;
      case "golden-retriever-responder":
        return totalResponses.length >= 6;
      case "emotionally-available-ish":
        return deeperReveals >= 3;
      case "photo-dump-demon":
        return photoResponses >= 4;
      case "red-flag-analyst":
        return redFlagPrompts >= 3;
      case "little-miss-overexplains":
        return overExplainResponses >= 5;
      case "soft-launch-survivor":
        return getCurrentStreak(state) >= 3;
      case "michelin-menace":
        return rateThisPrompts >= 3;
      default:
        return false;
    }
  }).map((badge) => badge.id);
}

export function getBadgeDefinitions() {
  return BADGES;
}

function createHighlight(
  title: string,
  instanceId: string | null,
  caption: string,
): WeeklyHighlight {
  return { title, instanceId, caption };
}

export function buildWeeklyRecap(
  state: AppState,
  referenceDayKey = getTodayDayKey(),
): WeeklyRecap {
  const end = parseISO(`${referenceDayKey}T00:00:00.000Z`);
  const start = subDays(end, 6);
  const recentDayKeys = eachDayOfInterval({ start, end }).map((day) =>
    getTodayDayKey(day),
  );
  const revealedInstances = recentDayKeys.flatMap((dayKey) =>
    (state.dailySets[dayKey]?.promptInstanceIds ?? [])
      .map((instanceId) => state.promptInstances[instanceId])
      .filter(Boolean)
      .filter((instance) => isInstanceRevealed(state, instance.id)),
  );
  const scored = revealedInstances.map((instance) => {
    const pair = getResponsePair(state, instance.id);
    const prompt = getPromptDefinition(state, instance.promptId)!;
    const score = similarityScore(pair.self!, pair.partner!);

    return {
      instance,
      prompt,
      score,
      pair,
      hasPhoto:
        pair.self?.responseType === "photo" || pair.partner?.responseType === "photo",
      combinedLength: sum([
        pair.self?.text?.length ?? 0,
        pair.partner?.text?.length ?? 0,
      ]),
    };
  });

  const funniest =
    [...scored]
      .filter(({ prompt }) => prompt.bucket === "playful")
      .sort((left, right) => right.combinedLength - left.combinedLength)[0] ?? null;
  const sweetest =
    [...scored]
      .filter(({ prompt }) => prompt.bucket === "deeper")
      .sort((left, right) => right.score - left.score)[0] ?? null;
  const chaotic =
    [...scored]
      .filter(({ prompt }) =>
        ["Red Flag / Green Flag", "Side Quest", "Delulu Court", "Tiny Fights"].includes(
          prompt.category,
        ),
      )
      .sort((left, right) => left.score - right.score)[0] ?? funniest ?? null;
  const bestPhoto =
    [...scored].find(({ hasPhoto }) => hasPhoto) ??
    [...scored].find(({ prompt }) => prompt.bucket === "visual") ??
    null;
  const matched = [...scored].sort((left, right) => right.score - left.score)[0] ?? null;
  const different = [...scored].sort((left, right) => left.score - right.score)[0] ?? null;

  return {
    startDayKey: recentDayKeys[0] ?? referenceDayKey,
    endDayKey: recentDayKeys[recentDayKeys.length - 1] ?? referenceDayKey,
    totalCompletedPrompts: revealedInstances.length,
    sharedDayCount: recentDayKeys.filter((dayKey) => isDayComplete(state, dayKey)).length,
    streakCount: getCurrentStreak(state, referenceDayKey),
    totalReveals: getTotalReveals(state),
    badgeIds: getEarnedBadgeIds(state),
    funniest: createHighlight(
      "funniest exchange",
      funniest?.instance.id ?? null,
      funniest
        ? "This one had no business being this funny."
        : "The funniest exchange is waiting for tonight’s first truly unserious answer.",
    ),
    sweetest: createHighlight(
      "sweetest moment",
      sweetest?.instance.id ?? null,
      sweetest
        ? "Soft hours activated."
        : "A softer reveal will land here once both of you answer one of the deeper prompts.",
    ),
    chaotic: createHighlight(
      "most chaotic answer",
      chaotic?.instance.id ?? null,
      chaotic
        ? "Respectfully, this was a red flag in a very attractive font."
        : "No certified chaos yet. Give it time.",
    ),
    bestPhoto: createHighlight(
      "best photo",
      bestPhoto?.instance.id ?? null,
      bestPhoto?.hasPhoto
        ? "Absolutely sickening in the best way."
        : "Your next photo prompt is probably going to carry this section.",
    ),
    matched: createHighlight(
      "one time you matched",
      matched?.instance.id ?? null,
      matched
        ? "Same wavelength, somehow."
        : "The first matchy answer of the week will show up here.",
    ),
    different: createHighlight(
      "one time you were hilariously different",
      different?.instance.id ?? null,
      different
        ? "Not aligned, still cute."
        : "The first wildly different answer pair of the week will show up here.",
    ),
  };
}

export function getStats(state: AppState) {
  return {
    sharedDayCount: getSharedDayCount(state),
    currentStreak: getCurrentStreak(state),
    totalReveals: getTotalReveals(state),
    earnedBadgeIds: getEarnedBadgeIds(state),
    queuedCustomPromptCount: getQueuedCustomPrompts(state).length,
    activeCustomPromptCount: getActiveCustomPromptCount(state),
  };
}

export function getPromptById(promptId: string) {
  return PROMPT_BY_ID[promptId];
}

export function getPromptByInstance(state: AppState, instanceId: string) {
  const instance = state.promptInstances[instanceId];
  return instance ? getPromptDefinition(state, instance.promptId) : null;
}

export function getPromptInstancesForDay(state: AppState, dayKey: string) {
  return (state.dailySets[dayKey]?.promptInstanceIds ?? [])
    .map((instanceId) => state.promptInstances[instanceId])
    .filter(Boolean)
    .sort((left, right) => left.slot - right.slot);
}

export function getPendingRevealIds(state: AppState, activePersonaId: PersonaId) {
  return Object.values(state.promptInstances)
    .filter((instance) => getPromptStatus(state, instance.id, activePersonaId) === "ready")
    .sort((left, right) => right.dayKey.localeCompare(left.dayKey))
    .map((instance) => instance.id);
}

export function getQueuedCustomPrompts(state: AppState, dayKey = getTodayDayKey()) {
  const usedPromptIds = getUsedPromptIds(state);

  return Object.values(state.customPrompts)
    .filter((prompt) => !usedPromptIds.has(prompt.id) && prompt.availableFromDayKey >= dayKey)
    .sort((left, right) =>
      left.availableFromDayKey === right.availableFromDayKey
        ? left.createdAt.localeCompare(right.createdAt)
        : left.availableFromDayKey.localeCompare(right.availableFromDayKey),
    );
}

export function getActiveCustomPromptCount(state: AppState, dayKey = getTodayDayKey()) {
  const usedPromptIds = getUsedPromptIds(state);

  return Object.values(state.customPrompts).filter(
    (prompt) =>
      !usedPromptIds.has(prompt.id) && isCustomPromptEligible(prompt, dayKey),
  ).length;
}

export function createProfile(input: {
  selfName: string;
  partnerName: string;
  selfTimezone: string;
  partnerTimezone: string;
  vibe: VibePreference;
  theme?: ThemeMode;
  startedAtDayKey?: string;
}): CoupleProfile {
  return {
    selfName: input.selfName.trim() || "You",
    partnerName: input.partnerName.trim() || "Your person",
    selfTimezone: input.selfTimezone,
    partnerTimezone: input.partnerTimezone,
    startedAtDayKey: input.startedAtDayKey ?? getTodayDayKey(),
    vibe: input.vibe,
    theme: input.theme ?? "light",
    notificationWindow: {
      startHour: 19,
      endHour: 22,
    },
    activePersonaId: "self",
  };
}

export function buildOnboardingCustomPromptWindow(startDayKey: string) {
  return {
    availableFromDayKey: startDayKey,
    expiresAfterDayKey: getTodayDayKey(
      addDays(parseISO(`${startDayKey}T00:00:00.000Z`), 13),
    ),
  };
}

export function createCustomPromptDefinition(
  input: CustomPromptDraftInput,
): CustomPromptDefinition {
  const meta = getCategoryMeta(input.category);
  const normalizedText = input.text.trim();

  return {
    id: `custom-${normalizedText
      .toLowerCase()
      .replaceAll(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")}-${crypto.randomUUID().slice(0, 8)}`,
    text: normalizedText,
    category: input.category,
    bucket: meta.bucket,
    suggestedResponseType: meta.suggestedResponseType,
    textGuidance: meta.textGuidance,
    source: input.source,
    createdBy: input.createdBy,
    createdAt: new Date().toISOString(),
    availableFromDayKey: input.availableFromDayKey,
    expiresAfterDayKey: input.expiresAfterDayKey,
  };
}
