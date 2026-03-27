"use client";

import { addDays } from "date-fns";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";

import {
  APP_STORAGE_KEY,
  buildOnboardingCustomPromptWindow,
  buildWeeklyRecap,
  createCustomPromptDefinition,
  createEmptyState,
  createProfile,
  createSeededState,
  ensureDayExists,
  getBadgeDefinitions,
  getPendingRevealIds,
  getPromptByInstance,
  getPromptDefinition,
  getPromptInstancesForDay,
  getQueuedCustomPrompts,
  getStats,
  getTodayDayKey,
  buildVerdictLabel,
} from "@/lib/engine";
import {
  addLiveCustomPrompt,
  buildRealtimeChannel,
  createLiveCouple,
  ensureAnonymousSession,
  fetchLiveSnapshot,
  joinLiveCouple,
  removeLiveCustomPrompt,
  removeRealtimeChannel,
  setLiveReaction,
  signOutLive,
  submitLiveResponse,
  updateLiveSettings,
  type LiveMember,
} from "@/lib/live-sync";
import {
  clearMediaRecords,
  deleteMediaRecord,
  saveMediaRecord,
} from "@/lib/media-store";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase";
import type {
  AppMode,
  AppState,
  CoupleProfile,
  CustomPromptDraftInput,
  LiveSessionInfo,
  OnboardingInput,
  PersonaId,
  PromptCategory,
  SubmitResponseInput,
  ThemeMode,
} from "@/lib/types";

interface AppContextValue {
  hydrated: boolean;
  mode: AppMode;
  canSwitchPersona: boolean;
  state: AppState;
  profile: CoupleProfile | null;
  todayKey: string;
  todayInstances: ReturnType<typeof getPromptInstancesForDay>;
  pendingRevealIds: string[];
  weeklyRecap: ReturnType<typeof buildWeeklyRecap>;
  stats: ReturnType<typeof getStats>;
  badgeDefinitions: ReturnType<typeof getBadgeDefinitions>;
  queuedCustomPrompts: ReturnType<typeof getQueuedCustomPrompts>;
  liveSession: LiveSessionInfo;
  errorMessage: string | null;
  clearError(): void;
  getPromptById(promptId: string): ReturnType<typeof getPromptDefinition>;
  getPromptByInstance: typeof getPromptByInstance;
  getResponses(instanceId: string): AppState["responses"][string];
  initializeDemo(input: OnboardingInput): Promise<void>;
  switchPersona(personaId: PersonaId): void;
  updateSettings(input: Partial<CoupleProfile>): Promise<void>;
  addCustomPrompt(input: {
    text: string;
    category: PromptCategory;
    source?: CustomPromptDraftInput["source"];
  }): Promise<void>;
  removeCustomPrompt(promptId: string): Promise<void>;
  submitResponse(instanceId: string, input: SubmitResponseInput): Promise<void>;
  setReaction(instanceId: string, emoji: string): Promise<void>;
  resetDemo(): Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const DEFAULT_LIVE_SESSION: LiveSessionInfo = {
  inviteCode: null,
  shareUrl: null,
  partnerJoined: false,
  connectionLabel: "offline",
  signedIn: false,
};

function applyTheme(theme: ThemeMode) {
  document.documentElement.dataset.theme = theme;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const mode: AppMode = isSupabaseConfigured() ? "live" : "local";
  const supabase = useMemo(
    () => (mode === "live" ? getSupabaseBrowserClient() : null),
    [mode],
  );

  const [state, setState] = useState<AppState>(() => createEmptyState());
  const [hydrated, setHydrated] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [liveSession, setLiveSession] = useState<LiveSessionInfo>(DEFAULT_LIVE_SESSION);
  const [liveMember, setLiveMember] = useState<LiveMember | null>(null);

  const liveChannelRef = useRef<RealtimeChannel | null>(null);
  const liveCoupleIdRef = useRef<string | null>(null);

  const refreshLiveState = useCallback(async () => {
    if (!supabase) {
      setHydrated(true);
      return;
    }

    try {
      setLiveSession((current) => ({
        ...current,
        connectionLabel: current.signedIn ? current.connectionLabel : "connecting",
      }));

      const user = await ensureAnonymousSession(supabase);
      const snapshot = await fetchLiveSnapshot(supabase, user);

      setState(snapshot.state);
      setLiveMember(snapshot.member);
      setLiveSession({
        inviteCode: snapshot.inviteCode,
        shareUrl:
          snapshot.inviteCode && typeof window !== "undefined"
            ? `${window.location.origin}/onboarding?invite=${snapshot.inviteCode}`
            : null,
        partnerJoined: snapshot.partnerJoined,
        connectionLabel: "connected",
        signedIn: true,
      });
      setErrorMessage(null);
    } catch (error) {
      setLiveSession((current) => ({
        ...current,
        connectionLabel: "offline",
      }));
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Live sync had a moment. Try again in a second.",
      );
    } finally {
      setHydrated(true);
    }
  }, [supabase]);

  useEffect(() => {
    if (mode !== "local") {
      return;
    }

    try {
      const raw = window.localStorage.getItem(APP_STORAGE_KEY);

      if (!raw) {
        setState(createEmptyState());
        setHydrated(true);
        return;
      }

      const parsed = JSON.parse(raw) as AppState;
      const normalized = {
        ...parsed,
        customPrompts: parsed.customPrompts ?? {},
      };
      const nextState = ensureDayExists(normalized, getTodayDayKey());
      setState({
        ...nextState,
        customPrompts: nextState.customPrompts ?? {},
      });
      setHydrated(true);
    } catch {
      setState(createEmptyState());
      setHydrated(true);
    }
  }, [mode]);

  useEffect(() => {
    if (mode !== "live" || !supabase) {
      return;
    }

    void refreshLiveState();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void refreshLiveState();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [mode, refreshLiveState, supabase]);

  useEffect(() => {
    if (mode !== "local" || !hydrated) {
      return;
    }

    window.localStorage.setItem(APP_STORAGE_KEY, JSON.stringify(state));
  }, [hydrated, mode, state]);

  useEffect(() => {
    applyTheme(state.profile?.theme ?? "light");
  }, [state.profile?.theme]);

  useEffect(() => {
    if (mode !== "local" || !hydrated) {
      return;
    }

    setState((current) => ensureDayExists(current, getTodayDayKey()));
  }, [hydrated, mode, state.profile?.vibe]);

  useEffect(() => {
    if (mode !== "live" || !supabase) {
      return;
    }

    const coupleId = liveMember?.coupleId ?? null;

    if (!coupleId) {
      liveCoupleIdRef.current = null;
      void removeRealtimeChannel(supabase, liveChannelRef.current);
      liveChannelRef.current = null;
      return;
    }

    if (liveCoupleIdRef.current === coupleId && liveChannelRef.current) {
      return;
    }

    liveCoupleIdRef.current = coupleId;
    void removeRealtimeChannel(supabase, liveChannelRef.current);
    liveChannelRef.current = buildRealtimeChannel(supabase, coupleId, () => {
      void refreshLiveState();
    });

    return () => {
      void removeRealtimeChannel(supabase, liveChannelRef.current);
      liveChannelRef.current = null;
    };
  }, [liveMember?.coupleId, mode, refreshLiveState, supabase]);

  const initializeDemo = useCallback<AppContextValue["initializeDemo"]>(
    async (input) => {
      if (mode === "local") {
        await clearMediaRecords();
        const profile = createProfile(input);
        const onboardingWindow = buildOnboardingCustomPromptWindow(profile.startedAtDayKey);
        const customPrompts = (input.onboardingCustomPrompts ?? [])
          .filter((prompt) => prompt.text.trim().length > 0)
          .map((prompt) =>
            createCustomPromptDefinition({
              text: prompt.text,
              category: prompt.category,
              createdBy: prompt.createdBy,
              source: "onboarding",
              availableFromDayKey: onboardingWindow.availableFromDayKey,
              expiresAfterDayKey: onboardingWindow.expiresAfterDayKey,
            }),
          );
        setState(createSeededState(profile, customPrompts));
        setErrorMessage(null);
        return;
      }

      if (!supabase) {
        return;
      }

      try {
        const user = await ensureAnonymousSession(supabase);

        if (input.mode === "join") {
          await joinLiveCouple(supabase, user, input);
        } else {
          await createLiveCouple(supabase, user, input);
        }

        await refreshLiveState();
        setErrorMessage(null);
      } catch (error) {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Setting up the live couple failed. Try once more.",
        );
        throw error;
      }
    },
    [mode, refreshLiveState, supabase],
  );

  const switchPersona = useCallback((personaId: PersonaId) => {
    if (mode !== "local") {
      return;
    }

    setState((current) => {
      if (!current.profile) {
        return current;
      }

      return {
        ...current,
        profile: {
          ...current.profile,
          activePersonaId: personaId,
        },
      };
    });
  }, [mode]);

  const updateSettings = useCallback<AppContextValue["updateSettings"]>(
    async (input) => {
      if (mode === "local") {
        setState((current) => {
          if (!current.profile) {
            return current;
          }

          return {
            ...current,
            profile: {
              ...current.profile,
              ...input,
            },
          };
        });
        return;
      }

      if (!supabase || !liveMember) {
        return;
      }

      setState((current) => {
        if (!current.profile) {
          return current;
        }

        return {
          ...current,
          profile: {
            ...current.profile,
            ...input,
          },
        };
      });

      try {
        await updateLiveSettings(supabase, liveMember.coupleId, input);
        await refreshLiveState();
      } catch (error) {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Settings would not sync right now.",
        );
      }
    },
    [liveMember, mode, refreshLiveState, supabase],
  );

  const addCustomPrompt = useCallback<AppContextValue["addCustomPrompt"]>(
    async (input) => {
      if (mode === "local") {
        setState((current) => {
          if (!current.profile) {
            return current;
          }

          const tomorrow = getTodayDayKey(addDays(new Date(), 1));
          const customPrompt = createCustomPromptDefinition({
            text: input.text,
            category: input.category,
            createdBy: current.profile.activePersonaId,
            source: input.source ?? "suggestion",
            availableFromDayKey: tomorrow,
          });

          return {
            ...current,
            customPrompts: {
              ...current.customPrompts,
              [customPrompt.id]: customPrompt,
            },
          };
        });
        return;
      }

      if (!supabase || !liveMember || !state.profile) {
        return;
      }

      try {
        await addLiveCustomPrompt(supabase, liveMember.coupleId, state.profile.activePersonaId, {
          text: input.text,
          category: input.category,
          source: input.source ?? "suggestion",
        });
      } catch (error) {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "That custom prompt refused to queue.",
        );
      }
    },
    [liveMember, mode, state.profile, supabase],
  );

  const removeCustomPrompt = useCallback<AppContextValue["removeCustomPrompt"]>(
    async (promptId) => {
      if (mode === "local") {
        setState((current) => {
          if (!current.customPrompts[promptId]) {
            return current;
          }

          const nextCustomPrompts = { ...current.customPrompts };
          delete nextCustomPrompts[promptId];

          return {
            ...current,
            customPrompts: nextCustomPrompts,
          };
        });
        return;
      }

      if (!supabase || !liveMember) {
        return;
      }

      try {
        await removeLiveCustomPrompt(supabase, liveMember.coupleId, promptId);
      } catch (error) {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Could not remove that custom prompt right now.",
        );
      }
    },
    [liveMember, mode, supabase],
  );

  const submitResponse = useCallback<AppContextValue["submitResponse"]>(
    async (instanceId, input) => {
      if (mode === "local") {
        let media = undefined;

        setState((current) => ensureDayExists(current, getTodayDayKey()));

        if (input.responseType === "photo" && input.file) {
          media = await saveMediaRecord({
            blob: input.file,
            kind: "photo",
            name: input.file.name || "untitled-photo",
          });
        }

        if (input.responseType === "voice" && input.audioBlob) {
          media = await saveMediaRecord({
            blob: input.audioBlob,
            kind: "voice",
            name: "voice-note.webm",
            durationSec: input.durationSec,
          });
        }

        setState((current) => {
          const profile = current.profile;
          const existingPair = current.responses[instanceId] ?? {};

          if (!profile || !current.promptInstances[instanceId]) {
            return current;
          }

          const activePersonaId = profile.activePersonaId;
          const previousMediaId = existingPair[activePersonaId]?.media?.id;
          if (previousMediaId && previousMediaId !== media?.id) {
            void deleteMediaRecord(previousMediaId);
          }

          const nextResponses = {
            ...existingPair,
            [activePersonaId]: {
              personaId: activePersonaId,
              responseType: input.responseType,
              text: input.text?.trim() || undefined,
              media,
              createdAt: new Date().toISOString(),
            },
          };

          const nextInstance = current.promptInstances[instanceId];
          const selfResponse = nextResponses.self;
          const partnerResponse = nextResponses.partner;

          return {
            ...current,
            responses: {
              ...current.responses,
              [instanceId]: nextResponses,
            },
            promptInstances: {
              ...current.promptInstances,
              [instanceId]: {
                ...nextInstance,
                verdictLabel:
                  selfResponse && partnerResponse
                    ? buildVerdictLabel(
                        nextInstance,
                        selfResponse,
                        partnerResponse,
                        getPromptDefinition(current, nextInstance.promptId),
                      )
                    : nextInstance.verdictLabel,
              },
            },
          };
        });
        return;
      }

      if (!supabase || !liveMember || !state.profile) {
        return;
      }

      try {
        await submitLiveResponse(
          supabase,
          liveMember.coupleId,
          state.profile.activePersonaId,
          state,
          instanceId,
          input,
        );
      } catch (error) {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "That answer did not sync. Try once more.",
        );
      }
    },
    [liveMember, mode, state, supabase],
  );

  const setReaction = useCallback<AppContextValue["setReaction"]>(
    async (instanceId, emoji) => {
      if (mode === "local") {
        setState((current) => {
          if (!current.profile || !current.promptInstances[instanceId]) {
            return current;
          }

          return {
            ...current,
            promptInstances: {
              ...current.promptInstances,
              [instanceId]: {
                ...current.promptInstances[instanceId],
                reactions: {
                  ...current.promptInstances[instanceId].reactions,
                  [current.profile.activePersonaId]: emoji,
                },
              },
            },
          };
        });
        return;
      }

      if (!supabase || !liveMember || !state.profile || !state.promptInstances[instanceId]) {
        return;
      }

      const reactions = {
        ...state.promptInstances[instanceId].reactions,
        [state.profile.activePersonaId]: emoji,
      };

      setState((current) => ({
        ...current,
        promptInstances: {
          ...current.promptInstances,
          [instanceId]: {
            ...current.promptInstances[instanceId],
            reactions,
          },
        },
      }));

      try {
        await setLiveReaction(supabase, liveMember.coupleId, instanceId, reactions);
      } catch (error) {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Reaction sync glitched. The taste was still excellent.",
        );
      }
    },
    [liveMember, mode, state.profile, state.promptInstances, supabase],
  );

  const resetDemo = useCallback(async () => {
    if (mode === "local") {
      await clearMediaRecords();
      window.localStorage.removeItem(APP_STORAGE_KEY);
      setState(createEmptyState());
      setErrorMessage(null);
      return;
    }

    if (!supabase) {
      return;
    }

    await signOutLive(supabase);
    setState(createEmptyState());
    setLiveMember(null);
    setLiveSession(DEFAULT_LIVE_SESSION);
    setErrorMessage(null);
    setHydrated(true);
  }, [mode, supabase]);

  const todayKey = getTodayDayKey();
  const profile = state.profile;
  const todayInstances = useMemo(
    () => getPromptInstancesForDay(state, todayKey),
    [state, todayKey],
  );
  const pendingRevealIds = useMemo(
    () => (profile ? getPendingRevealIds(state, profile.activePersonaId) : []),
    [profile, state],
  );
  const weeklyRecap = useMemo(() => buildWeeklyRecap(state, todayKey), [state, todayKey]);
  const stats = useMemo(() => getStats(state), [state]);
  const badgeDefinitions = useMemo(() => getBadgeDefinitions(), []);
  const queuedCustomPrompts = useMemo(
    () => getQueuedCustomPrompts(state, todayKey),
    [state, todayKey],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      hydrated,
      mode,
      canSwitchPersona: mode === "local",
      state,
      profile,
      todayKey,
      todayInstances,
      pendingRevealIds,
      weeklyRecap,
      stats,
      badgeDefinitions,
      queuedCustomPrompts,
      liveSession,
      errorMessage,
      clearError() {
        setErrorMessage(null);
      },
      getPromptById(promptId) {
        return getPromptDefinition(state, promptId);
      },
      getPromptByInstance,
      getResponses(instanceId) {
        return state.responses[instanceId] ?? {};
      },
      initializeDemo,
      switchPersona,
      updateSettings,
      addCustomPrompt,
      removeCustomPrompt,
      submitResponse,
      setReaction,
      resetDemo,
    }),
    [
      addCustomPrompt,
      badgeDefinitions,
      errorMessage,
      hydrated,
      initializeDemo,
      liveSession,
      mode,
      pendingRevealIds,
      profile,
      queuedCustomPrompts,
      removeCustomPrompt,
      resetDemo,
      setReaction,
      state,
      stats,
      submitResponse,
      switchPersona,
      todayInstances,
      todayKey,
      updateSettings,
      weeklyRecap,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useParallelPlay() {
  const context = useContext(AppContext);

  if (!context) {
    throw new Error("useParallelPlay must be used within AppProvider");
  }

  return context;
}
