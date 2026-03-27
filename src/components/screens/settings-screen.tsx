"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { useParallelPlay } from "@/components/providers/app-provider";
import {
  Button,
  Panel,
  Pill,
  ScreenLoader,
  SectionHeading,
} from "@/components/ui/primitives";
import { getTimezoneOptions } from "@/lib/timezones";
import type { PromptCategory, ThemeMode, VibePreference } from "@/lib/types";

const HOURS = Array.from({ length: 24 }, (_, index) => index);
const VIBES: { id: VibePreference; label: string }[] = [
  { id: "mostly-goofy", label: "Mostly Goofy" },
  { id: "balanced", label: "Balanced" },
  { id: "mostly-deeper", label: "Mostly Deeper" },
];
const THEMES: { id: ThemeMode; label: string }[] = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
];
const SUGGESTION_CATEGORIES: PromptCategory[] = [
  "Show Me",
  "Rate This",
  "Side Quest",
  "Soft Hours",
  "Guess Me",
  "Couple Lore",
  "Tiny Fights",
  "Red Flag / Green Flag",
];

export function SettingsScreen() {
  const router = useRouter();
  const {
    hydrated,
    mode,
    profile,
    updateSettings,
    resetDemo,
    addCustomPrompt,
    queuedCustomPrompts,
    removeCustomPrompt,
    liveSession,
    errorMessage,
  } = useParallelPlay();
  const timezones = useMemo(() => getTimezoneOptions(), []);
  const [suggestionText, setSuggestionText] = useState("");
  const [suggestionCategory, setSuggestionCategory] =
    useState<PromptCategory>("Side Quest");

  useEffect(() => {
    if (hydrated && !profile) {
      router.replace("/onboarding");
    }
  }, [hydrated, profile, router]);

  if (!hydrated || !profile) {
    return <ScreenLoader label="Loading your settings..." />;
  }

  return (
    <div className="space-y-4">
      {mode === "live" ? (
        <Panel className="space-y-4">
          <SectionHeading
            title="Live sync"
            detail="This couple now lives beyond one browser tab."
          />
          <div className="flex flex-wrap gap-2">
            <Pill>status: {liveSession.connectionLabel}</Pill>
            <Pill>{liveSession.partnerJoined ? "paired" : "waiting for your person"}</Pill>
            {liveSession.inviteCode ? <Pill>{liveSession.inviteCode}</Pill> : null}
          </div>
          <div className="flex flex-wrap gap-2">
            {liveSession.shareUrl ? (
              <Button
                variant="ghost"
                onClick={async () => {
                  await navigator.clipboard.writeText(liveSession.shareUrl ?? "");
                }}
              >
                Copy invite link
              </Button>
            ) : null}
            {liveSession.inviteCode ? (
              <Button
                onClick={async () => {
                  await navigator.clipboard.writeText(liveSession.inviteCode ?? "");
                }}
              >
                Copy invite code
              </Button>
            ) : null}
          </div>
          {errorMessage ? (
            <p className="text-sm text-[var(--accent-strong)]">{errorMessage}</p>
          ) : null}
        </Panel>
      ) : null}

      <Panel className="space-y-4">
        <SectionHeading
          title="Timezones"
          detail="Keep the context honest, even if the days don’t overlap."
        />
        <SettingsField label="Your timezone">
          <select
            value={profile.selfTimezone}
            onChange={(event) => {
              void updateSettings({ selfTimezone: event.target.value });
            }}
            className="w-full rounded-[20px] border border-[var(--border-soft)] bg-[var(--surface-soft)] px-4 py-3 text-[15px] text-[var(--text-strong)] outline-none"
          >
            {timezones.map((timezone) => (
              <option key={timezone} value={timezone}>
                {timezone}
              </option>
            ))}
          </select>
        </SettingsField>
        <SettingsField label="Partner timezone">
          <select
            value={profile.partnerTimezone}
            onChange={(event) => {
              void updateSettings({ partnerTimezone: event.target.value });
            }}
            className="w-full rounded-[20px] border border-[var(--border-soft)] bg-[var(--surface-soft)] px-4 py-3 text-[15px] text-[var(--text-strong)] outline-none"
          >
            {timezones.map((timezone) => (
              <option key={timezone} value={timezone}>
                {timezone}
              </option>
            ))}
          </select>
        </SettingsField>
      </Panel>

      <Panel className="space-y-4">
        <SectionHeading
          title="Notification window"
          detail="Mocked for MVP, but still useful for tone and timing."
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <SettingsField label="Start hour">
            <select
              value={profile.notificationWindow.startHour}
              onChange={(event) => {
                void updateSettings({
                  notificationWindow: {
                    ...profile.notificationWindow,
                    startHour: Number(event.target.value),
                  },
                });
              }}
              className="w-full rounded-[20px] border border-[var(--border-soft)] bg-[var(--surface-soft)] px-4 py-3 text-[15px] text-[var(--text-strong)] outline-none"
            >
              {HOURS.map((hour) => (
                <option key={hour} value={hour}>
                  {hour}:00
                </option>
              ))}
            </select>
          </SettingsField>
          <SettingsField label="End hour">
            <select
              value={profile.notificationWindow.endHour}
              onChange={(event) => {
                void updateSettings({
                  notificationWindow: {
                    ...profile.notificationWindow,
                    endHour: Number(event.target.value),
                  },
                });
              }}
              className="w-full rounded-[20px] border border-[var(--border-soft)] bg-[var(--surface-soft)] px-4 py-3 text-[15px] text-[var(--text-strong)] outline-none"
            >
              {HOURS.map((hour) => (
                <option key={hour} value={hour}>
                  {hour}:00
                </option>
              ))}
            </select>
          </SettingsField>
        </div>
      </Panel>

      <Panel className="space-y-4">
        <SectionHeading title="Prompt vibe" detail="A bias, not a personality test." />
        <div className="grid gap-2">
          {VIBES.map((vibe) => {
            const active = profile.vibe === vibe.id;
            return (
              <button
                key={vibe.id}
                type="button"
                onClick={() => {
                  void updateSettings({ vibe: vibe.id });
                }}
                className={`rounded-[22px] border px-4 py-3 text-left transition ${
                  active
                    ? "border-[var(--accent)] bg-[var(--surface-soft)]"
                    : "border-[var(--border-soft)] bg-[var(--surface)]"
                }`}
              >
                <p className="font-medium text-[var(--text-strong)]">{vibe.label}</p>
              </button>
            );
          })}
        </div>
      </Panel>

      <Panel className="space-y-4">
        <SectionHeading title="Theme" detail="Make dark mode especially worth it." />
        <div className="flex gap-2">
          {THEMES.map((theme) => {
            const active = profile.theme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => {
                  void updateSettings({ theme: theme.id });
                }}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-[var(--accent-strong)] text-white"
                    : "bg-[var(--surface-soft)] text-[var(--text-soft)]"
                }`}
              >
                {theme.label}
              </button>
            );
          })}
        </div>
      </Panel>

      <Panel className="space-y-4">
        <SectionHeading
          title="Custom prompts"
          detail="Always open. Suggestions added here can start showing up the very next day."
        />
        <div className="grid gap-3">
          <SettingsField
            label={`Suggesting as ${
              profile.activePersonaId === "self" ? profile.selfName : profile.partnerName
            }`}
          >
            <select
              value={suggestionCategory}
              onChange={(event) =>
                setSuggestionCategory(event.target.value as PromptCategory)
              }
              className="w-full rounded-[20px] border border-[var(--border-soft)] bg-[var(--surface-soft)] px-4 py-3 text-[15px] text-[var(--text-strong)] outline-none"
            >
              {SUGGESTION_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </SettingsField>
          <SettingsField label="Prompt text">
            <textarea
              value={suggestionText}
              onChange={(event) => setSuggestionText(event.target.value)}
              placeholder="Write something suspiciously specific to the two of you."
              className="min-h-28 w-full rounded-[20px] border border-[var(--border-soft)] bg-[var(--surface-soft)] px-4 py-3 text-[15px] text-[var(--text-strong)] outline-none"
            />
          </SettingsField>
          <Button
            onClick={async () => {
              if (!suggestionText.trim()) {
                return;
              }
              await addCustomPrompt({
                text: suggestionText,
                category: suggestionCategory,
              });
              setSuggestionText("");
            }}
          >
            Queue for tomorrow
          </Button>
        </div>

        <div className="grid gap-3">
          {queuedCustomPrompts.length ? (
            queuedCustomPrompts.map((prompt) => (
              <div
                key={prompt.id}
                className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface-soft)]/65 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-2">
                    <Pill>{prompt.category}</Pill>
                    <Pill>
                      {prompt.source === "onboarding" ? "First two weeks" : "Queued"}
                    </Pill>
                    <Pill>
                      From{" "}
                      {prompt.createdBy === "self" ? profile.selfName : profile.partnerName}
                    </Pill>
                  </div>
                  <Button
                    variant="ghost"
                    onClick={async () => {
                      await removeCustomPrompt(prompt.id);
                    }}
                  >
                    Remove
                  </Button>
                </div>
                <p className="mt-3 text-sm leading-7 text-[var(--text-strong)]">
                  {prompt.text}
                </p>
                <p className="mt-2 text-xs uppercase tracking-[0.22em] text-[var(--text-muted)]">
                  Available from {prompt.availableFromDayKey}
                </p>
              </div>
            ))
          ) : (
            <p className="text-sm leading-6 text-[var(--text-soft)]">
              No custom prompts queued yet. Add one now and it can slip into tomorrow’s three.
            </p>
          )}
        </div>
      </Panel>

      <Panel className="space-y-3">
        <Pill>{mode === "live" ? "Live session" : "Local-only MVP"}</Pill>
        <p className="text-sm leading-7 text-[var(--text-soft)]">
          {mode === "live"
            ? "This device is signed into a shared couple session. Resetting here signs this device out, but it does not erase the other person’s data."
            : "Everything here lives in your browser so the demo stays fast and private. When you reset, the couple, answers, uploads, and badges all go with it."}
        </p>
        <Button
          variant="danger"
          onClick={async () => {
            await resetDemo();
            router.replace("/onboarding");
          }}
        >
          {mode === "live" ? "Sign out on this device" : "Reset demo data"}
        </Button>
      </Panel>
    </div>
  );
}

function SettingsField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="grid gap-2 text-sm font-medium text-[var(--text-soft)]">
      <span>{label}</span>
      {children}
    </label>
  );
}
