"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";

import { ResponsePreview } from "@/components/media-preview";
import { useParallelPlay } from "@/components/providers/app-provider";
import {
  Kicker,
  Panel,
  Pill,
  ScreenLoader,
  SectionHeading,
} from "@/components/ui/primitives";
import { formatDayKey } from "@/lib/utils";

export function RecapScreen() {
  const router = useRouter();
  const {
    hydrated,
    profile,
    state,
    weeklyRecap,
    badgeDefinitions,
    getPromptByInstance,
    getResponses,
  } = useParallelPlay();

  useEffect(() => {
    if (hydrated && !profile) {
      router.replace("/onboarding");
    }
  }, [hydrated, profile, router]);

  if (!hydrated || !profile) {
    return <ScreenLoader label="Building your weekly little lore dump..." />;
  }

  const earnedBadges = badgeDefinitions.filter((badge) =>
    weeklyRecap.badgeIds.includes(badge.id),
  );

  return (
    <div className="space-y-4">
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="overflow-hidden rounded-[32px] border border-[var(--border-soft)] bg-[linear-gradient(155deg,var(--surface)_0%,color-mix(in_oklab,var(--accent)_20%,var(--surface))_100%)] p-5 shadow-[var(--shadow-soft)]"
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <Kicker>Weekly recap</Kicker>
            <h1 className="text-4xl font-semibold leading-[1.02] tracking-tight text-[var(--text-strong)]">
              {profile.selfName} + {profile.partnerName}, one week of tiny rituals.
            </h1>
            <p className="max-w-xl text-[15px] leading-7 text-[var(--text-soft)]">
              {formatDayKey(weeklyRecap.startDayKey)} to {formatDayKey(weeklyRecap.endDayKey)}.
              Funniest, sweetest, most chaotic. Built to be screenshot-worthy.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            <RecapStat
              label="Completed prompts"
              value={`${weeklyRecap.totalCompletedPrompts}`}
            />
            <RecapStat label="Shared days" value={`${weeklyRecap.sharedDayCount}`} />
            <RecapStat label="Current streak" value={`${weeklyRecap.streakCount}`} />
            <RecapStat label="Total reveals" value={`${weeklyRecap.totalReveals}`} />
          </div>
        </div>
      </motion.section>

      <div className="grid gap-3">
        <HighlightCard
          title={weeklyRecap.funniest.title}
          caption={weeklyRecap.funniest.caption}
          prompt={
            weeklyRecap.funniest.instanceId
              ? getPromptByInstance(state, weeklyRecap.funniest.instanceId)
              : null
          }
          responses={
            weeklyRecap.funniest.instanceId
              ? getResponses(weeklyRecap.funniest.instanceId)
              : null
          }
        />
        <HighlightCard
          title={weeklyRecap.sweetest.title}
          caption={weeklyRecap.sweetest.caption}
          prompt={
            weeklyRecap.sweetest.instanceId
              ? getPromptByInstance(state, weeklyRecap.sweetest.instanceId)
              : null
          }
          responses={
            weeklyRecap.sweetest.instanceId
              ? getResponses(weeklyRecap.sweetest.instanceId)
              : null
          }
        />
        <HighlightCard
          title={weeklyRecap.chaotic.title}
          caption={weeklyRecap.chaotic.caption}
          prompt={
            weeklyRecap.chaotic.instanceId
              ? getPromptByInstance(state, weeklyRecap.chaotic.instanceId)
              : null
          }
          responses={
            weeklyRecap.chaotic.instanceId
              ? getResponses(weeklyRecap.chaotic.instanceId)
              : null
          }
        />
        <HighlightCard
          title={weeklyRecap.bestPhoto.title}
          caption={weeklyRecap.bestPhoto.caption}
          prompt={
            weeklyRecap.bestPhoto.instanceId
              ? getPromptByInstance(state, weeklyRecap.bestPhoto.instanceId)
              : null
          }
          responses={
            weeklyRecap.bestPhoto.instanceId
              ? getResponses(weeklyRecap.bestPhoto.instanceId)
              : null
          }
        />
        <HighlightCard
          title={weeklyRecap.matched.title}
          caption={weeklyRecap.matched.caption}
          prompt={
            weeklyRecap.matched.instanceId
              ? getPromptByInstance(state, weeklyRecap.matched.instanceId)
              : null
          }
          responses={
            weeklyRecap.matched.instanceId
              ? getResponses(weeklyRecap.matched.instanceId)
              : null
          }
        />
        <HighlightCard
          title={weeklyRecap.different.title}
          caption={weeklyRecap.different.caption}
          prompt={
            weeklyRecap.different.instanceId
              ? getPromptByInstance(state, weeklyRecap.different.instanceId)
              : null
          }
          responses={
            weeklyRecap.different.instanceId
              ? getResponses(weeklyRecap.different.instanceId)
              : null
          }
        />
      </div>

      <Panel className="space-y-3">
        <SectionHeading
          title="Badges earned"
          detail="Low-pressure trophies for showing up a little."
        />
        <div className="grid gap-3 sm:grid-cols-2">
          {earnedBadges.map((badge) => (
            <div
              key={badge.id}
              className={`rounded-[24px] bg-gradient-to-r ${badge.accent} p-4`}
            >
              <p className="font-semibold text-[var(--text-strong)]">{badge.name}</p>
              <p className="mt-1 text-sm leading-6 text-[var(--text-soft)]">
                {badge.description}
              </p>
            </div>
          ))}
          {!earnedBadges.length ? (
            <p className="text-sm text-[var(--text-soft)]">
              No badges yet, which honestly just means the era is still warming up.
            </p>
          ) : null}
        </div>
      </Panel>
    </div>
  );
}

function RecapStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)]/70 p-4">
      <p className="text-xs uppercase tracking-[0.24em] text-[var(--text-muted)]">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-[var(--text-strong)]">
        {value}
      </p>
    </div>
  );
}

function HighlightCard({
  title,
  caption,
  prompt,
  responses,
}: {
  title: string;
  caption: string;
  prompt: { text: string } | null;
  responses: { self?: unknown; partner?: unknown } | null;
}) {
  const selfResponse = (responses?.self ?? null) as Parameters<typeof ResponsePreview>[0]["response"];
  const partnerResponse = (responses?.partner ?? null) as Parameters<
    typeof ResponsePreview
  >[0]["response"];

  return (
    <Panel className="space-y-4">
      <div className="space-y-2">
        <Pill>{title}</Pill>
        <h2 className="text-xl font-semibold tracking-tight text-[var(--text-strong)]">
          {prompt?.text ?? "This moment is still waiting to happen."}
        </h2>
        <p className="text-sm leading-6 text-[var(--text-soft)]">{caption}</p>
      </div>
      {responses ? (
        <div className="grid gap-3 md:grid-cols-2">
          <ResponsePreview response={selfResponse} title="You" compact />
          <ResponsePreview response={partnerResponse} title="Your person" compact />
        </div>
      ) : null}
    </Panel>
  );
}
