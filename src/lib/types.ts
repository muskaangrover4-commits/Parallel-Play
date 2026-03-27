export type PersonaId = "self" | "partner";

export type ThemeMode = "light" | "dark";

export type AppMode = "local" | "live";

export type VibePreference =
  | "mostly-goofy"
  | "balanced"
  | "mostly-deeper";

export type PromptBucket = "visual" | "playful" | "deeper";

export type PromptCategory =
  | "Show Me"
  | "Rate This"
  | "Guess Me"
  | "Red Flag / Green Flag"
  | "Soft Hours"
  | "Side Quest"
  | "Delulu Court"
  | "Would You Still Like Me If"
  | "Tiny Fights"
  | "Couple Lore"
  | "Main Character Energy";

export type ResponseType = "text" | "photo" | "voice";

export type PromptCardStatus = "open" | "your-turn" | "waiting" | "ready";

export interface NotificationWindow {
  startHour: number;
  endHour: number;
}

export interface CoupleProfile {
  selfName: string;
  partnerName: string;
  selfTimezone: string;
  partnerTimezone: string;
  startedAtDayKey: string;
  vibe: VibePreference;
  notificationWindow: NotificationWindow;
  theme: ThemeMode;
  activePersonaId: PersonaId;
}

export interface PromptDefinition {
  id: string;
  text: string;
  category: PromptCategory;
  bucket: PromptBucket;
  suggestedResponseType: ResponseType;
  textGuidance?: string;
}

export interface CustomPromptDefinition extends PromptDefinition {
  source: "onboarding" | "suggestion";
  createdBy: PersonaId;
  createdAt: string;
  availableFromDayKey: string;
  expiresAfterDayKey?: string;
}

export interface StoredMediaMeta {
  id: string;
  kind: Exclude<ResponseType, "text">;
  name: string;
  mimeType: string;
  size: number;
  createdAt: string;
  durationSec?: number;
  storagePath?: string;
  publicUrl?: string;
}

export interface PromptResponse {
  personaId: PersonaId;
  responseType: ResponseType;
  text?: string;
  media?: StoredMediaMeta;
  createdAt: string;
}

export interface PromptInstance {
  id: string;
  dayKey: string;
  slot: 1 | 2 | 3;
  promptId: string;
  createdAt: string;
  verdictLabel: string | null;
  reactions: Partial<Record<PersonaId, string>>;
}

export interface DailyPromptSet {
  dayKey: string;
  promptInstanceIds: string[];
  createdAt: string;
}

export interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  accent: string;
}

export interface WeeklyHighlight {
  title: string;
  instanceId: string | null;
  caption: string;
}

export interface WeeklyRecap {
  startDayKey: string;
  endDayKey: string;
  totalCompletedPrompts: number;
  sharedDayCount: number;
  streakCount: number;
  totalReveals: number;
  badgeIds: string[];
  funniest: WeeklyHighlight;
  sweetest: WeeklyHighlight;
  chaotic: WeeklyHighlight;
  bestPhoto: WeeklyHighlight;
  matched: WeeklyHighlight;
  different: WeeklyHighlight;
}

export interface AppState {
  version: number;
  profile: CoupleProfile | null;
  dailySets: Record<string, DailyPromptSet>;
  promptInstances: Record<string, PromptInstance>;
  responses: Record<string, Partial<Record<PersonaId, PromptResponse>>>;
  customPrompts: Record<string, CustomPromptDefinition>;
}

export interface SubmitResponseInput {
  responseType: ResponseType;
  text?: string;
  file?: File;
  audioBlob?: Blob;
  durationSec?: number;
}

export interface OnboardingInput {
  mode?: "create" | "join";
  inviteCode?: string;
  selfName: string;
  partnerName: string;
  selfTimezone: string;
  partnerTimezone: string;
  vibe: VibePreference;
  theme?: ThemeMode;
  onboardingCustomPrompts?: Array<{
    text: string;
    category: PromptCategory;
    createdBy: PersonaId;
  }>;
}

export interface CustomPromptDraftInput {
  text: string;
  category: PromptCategory;
  createdBy: PersonaId;
  source: "onboarding" | "suggestion";
  availableFromDayKey: string;
  expiresAfterDayKey?: string;
}

export interface LiveSessionInfo {
  inviteCode: string | null;
  shareUrl: string | null;
  partnerJoined: boolean;
  connectionLabel: "connecting" | "connected" | "offline";
  signedIn: boolean;
}
