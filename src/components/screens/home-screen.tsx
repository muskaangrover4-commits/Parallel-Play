"use client";

import Link from "next/link";
import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Clock3, Flame, GalleryVerticalEnd, Sparkles, Trophy } from "lucide-react";
import { motion } from "framer-motion";

import { useParallelPlay } from "@/components/providers/app-provider";
import {
  Button,
  Kicker,
  Panel,
  Pill,
  ProgressBar,
  ScreenLoader,
  SectionHeading,
} from "@/components/ui/primitives";
import { getPromptStatus } from "@/lib/engine";
import { formatDayKey, otherPersona } from "@/lib/utils";

const STATUS_COPY = {
  open: "open now",
  "your-turn": "they already went first",
  waiting: "waiting on your person...",
  ready: "reveal unlocked",
};

export function HomeScreen() {
  const router = useRouter();
  const {
    hydrated,
    mode,
    profile,
    state,
    todayInstances,
    todayKey,
    pendingRevealIds,
    stats,
    badgeDefinitions,
    getPromptById,
    queuedCustomPrompts,
    liveSession,
    errorMessage,
    canSwitchPersona,
  } = useParallelPlay();

  useEffect(() => {
    if (hydrated && !profile) {
      router.replace("/onboarding");
    }
  }, [hydrated, profile, router]);

  const activePersonaId = profile?.activePersonaId ?? "self";
  const answeredCount = todayInstances.filter(
    (instance) => Boolean(state.responses[instance.id]?.[activePersonaId]),
  ).length;

  const earnedBadges = badgeDefinitions.filter((badge) =>
    stats.earnedBadgeIds.includes(badge.id),
  );

  const readyInstances = useMemo(
    () =>
      pendingRevealIds
        .map((instanceId) => state.promptInstances[instanceId])
        .filter(Boolean),
    [pendingRevealIds, state.promptInstances],
  );

  if (!hydrated || !profile) {
    return <ScreenLoader label="Opening your private little universe..." />;
  }

  return (
    <div className="space-y-5 pb-4">
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="overflow-hidden rounded-[32px] border border-[var(--border-soft)] bg-[linear-gradient(160deg,var(--surface)_0%,color-mix(in_oklab,var(--accent-soft)_42%,var(--surface))_100%)] p-5 shadow-[var(--shadow-soft)]"
      >
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2">
              <Kicker>Today&apos;s ritual</Kicker>
              <div className="space-y-1">
                <h1 className="text-[2rem] font-semibold leading-[1.05] tracking-tight text-[var(--text-strong)]">
                  {profile.activePersonaId === "self"
                    ? `Hey ${profile.selfName}, your three little prompts are here.`
                    : `${profile.partnerName}, your side of the ritual is waiting.`}
                </h1>
                <p className="max-w-md text-[15px] leading-7 text-[var(--text-soft)]">
                  {answeredCount === 0
                    ? "Answer one now and let the delayed reveal do the flirting for you."
                    : answeredCount === 3
                      ? "You answered. Love that for you."
                      : "Tiny progress counts. One prompt at a time."}
                </p>
              </div>
            </div>
            <Pill>{formatDayKey(todayKey)}</Pill>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <StatChip icon={Sparkles} label="Answered" value={`${answeredCount}/3`} />
            <StatChip icon={Flame} label="Current streak" value={`${stats.currentStreak} days`} />
            <StatChip icon={Trophy} label="Reveals unlocked" value={`${stats.totalReveals}`} />
          </div>

          <ProgressBar value={answeredCount} max={3} />
        </div>
      </motion.section>

      {mode === "live" ? (
        <Panel className="space-y-3">
          <SectionHeading
            title="Invite your person"
            detail="This is the piece that makes the MVP real on two phones."
          />
          <div className="grid gap-3 sm:grid-cols-[0.8fr_1.2fr]">
            <div className="rounded-[24px] border border-[var(--border-soft)] bg-[var(--surface-soft)]/65 p-4">
              <p className="text-xs uppercase tracking-[0.28em] text-[var(--text-muted)]">
                Invite code
              </p>
              <p className="mt-2 text-3xl font-semibold tracking-[0.22em] text-[var(--text-strong)]">
                {liveSession.inviteCode ?? "..." }
              </p>
            </div>
            <div className="space-y-3 rounded-[24px] border border-[var(--border-soft)] bg-[var(--surface-soft)]/65 p-4">
              <p className="text-sm leading-7 text-[var(--text-soft)]">
                {liveSession.partnerJoined
                  ? "Your person is in. The delayed reveal mechanic is officially a two-device situation."
                  : "Send the code or share link to your person. As soon as they join, both phones will see the same prompts and reveals."}
              </p>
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
                    Copy code
                  </Button>
                ) : null}
              </div>
            </div>
          </div>
          {errorMessage ? (
            <p className="text-sm text-[var(--accent-strong)]">{errorMessage}</p>
          ) : null}
        </Panel>
      ) : null}

      <section className="space-y-3">
        <SectionHeading
          title="Today’s prompts"
          detail="One visual, one chaotic, one softer. Exactly enough."
        />
        <div className="grid gap-3">
          {todayInstances.map((instance, index) => {
            const prompt = getPromptById(instance.promptId);
            const status = getPromptStatus(state, instance.id, profile.activePersonaId);
            const otherResponse = state.responses[instance.id]?.[
              otherPersona(profile.activePersonaId)
            ];

            return (
              <motion.div
                key={instance.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.06 }}
              >
                <Link
                  href={status === "ready" ? `/reveal/${instance.id}` : `/prompt/${instance.id}`}
                >
                  <Panel className="space-y-3 transition hover:-translate-y-0.5 hover:shadow-[0_20px_46px_rgba(34,18,34,0.12)]">
                    <div className="flex items-center justify-between gap-2">
                      <Pill>{prompt.category}</Pill>
                      <Pill>{STATUS_COPY[status]}</Pill>
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-lg font-semibold tracking-tight text-[var(--text-strong)]">
                        {prompt.text}
                      </h3>
                      <p className="text-sm text-[var(--text-soft)]">
                        Suggested vibe: {prompt.suggestedResponseType}. {prompt.textGuidance}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-sm text-[var(--text-muted)]">
                        {status === "your-turn" && otherResponse
                          ? "They already dropped theirs. You can unlock this one."
                          : status === "waiting"
                            ? "Locked until both of you overshare."
                            : status === "ready"
                              ? "This one is kind of everything."
                              : "Fast answer. Zero pressure."}
                      </div>
                      <span className="text-sm font-semibold text-[var(--accent-strong)]">
                        {status === "ready" ? "Open reveal" : "Open prompt"}
                      </span>
                    </div>
                  </Panel>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <SectionHeading
          title="Pending reveals"
          detail="The rewarding part. Locked until both of you answer."
        />
        {readyInstances.length ? (
          <div className="grid gap-3">
            {readyInstances.slice(0, 3).map((instance) => {
              const prompt = getPromptById(instance.promptId);
              return (
                <Link key={instance.id} href={`/reveal/${instance.id}`}>
                  <Panel className="flex items-center justify-between gap-4 transition hover:-translate-y-0.5 hover:shadow-[0_18px_42px_rgba(30,16,28,0.12)]">
                    <div className="space-y-1">
                      <Pill>Reveal unlocked</Pill>
                      <h3 className="font-semibold text-[var(--text-strong)]">{prompt.text}</h3>
                      <p className="text-sm text-[var(--text-soft)]">
                        Verdict: {instance.verdictLabel ?? "same wavelength"}
                      </p>
                    </div>
                    <GalleryVerticalEnd className="h-5 w-5 text-[var(--accent-strong)]" />
                  </Panel>
                </Link>
              );
            })}
          </div>
        ) : (
          <Panel className="space-y-2">
            <Pill>Nothing unlocked yet</Pill>
            <h3 className="text-lg font-semibold text-[var(--text-strong)]">
              The reveals arrive after the mutual oversharing.
            </h3>
            <p className="text-sm leading-6 text-[var(--text-soft)]">
              {canSwitchPersona
                ? "Answer one of today’s prompts or switch personas and let your person go first."
                : "Answer one of today’s prompts and wait for your person to send theirs from the other side."}
            </p>
          </Panel>
        )}
      </section>

      <section className="grid gap-3 sm:grid-cols-[1.2fr_0.8fr]">
        <Panel className="space-y-3">
          <SectionHeading
            title="Weekly recap"
            detail="Funniest, sweetest, most chaotic. Screenshot-friendly by design."
          />
          <p className="text-sm leading-7 text-[var(--text-soft)]">
            You’ve completed {stats.sharedDayCount} shared days together, unlocked{" "}
            {stats.totalReveals} reveals, and kept a {stats.currentStreak}-day streak alive
            without turning this into homework.
          </p>
          <Link href="/recap">
            <Button className="w-full">Open weekly recap</Button>
          </Link>
        </Panel>

        <Panel className="space-y-3">
          <SectionHeading
            title="Badges"
            detail="Low stakes. Slightly ridiculous. Weirdly affirming."
          />
          <div className="grid gap-2">
            {earnedBadges.slice(0, 3).map((badge) => (
              <div
                key={badge.id}
                className={`rounded-[22px] bg-gradient-to-r ${badge.accent} px-4 py-3 text-sm font-medium text-[var(--text-strong)]`}
              >
                {badge.name}
              </div>
            ))}
            {!earnedBadges.length ? (
              <p className="text-sm text-[var(--text-soft)]">
                Your first badge unlock is one or two rituals away.
              </p>
            ) : null}
          </div>
        </Panel>
      </section>

      <Panel className="space-y-3">
        <SectionHeading
          title="Custom prompt queue"
          detail="Your little inside jokes and hyper-specific bits live here."
        />
        <p className="text-sm leading-7 text-[var(--text-soft)]">
          {stats.queuedCustomPromptCount > 0
            ? `${stats.queuedCustomPromptCount} custom ${
                stats.queuedCustomPromptCount === 1 ? "prompt is" : "prompts are"
              } queued to start appearing from tomorrow onward.`
            : "No custom prompts queued yet. Add some in settings and they can start showing up tomorrow."}
        </p>
        {queuedCustomPrompts.slice(0, 2).map((prompt) => (
          <div
            key={prompt.id}
            className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface-soft)]/65 px-4 py-3"
          >
            <div className="flex flex-wrap gap-2">
              <Pill>{prompt.category}</Pill>
              <Pill>{prompt.availableFromDayKey}</Pill>
            </div>
            <p className="mt-2 text-sm leading-6 text-[var(--text-strong)]">{prompt.text}</p>
          </div>
        ))}
        <Link href="/settings">
          <Button variant="secondary" className="w-full">
            Suggest custom prompts
          </Button>
        </Link>
      </Panel>

      <Panel className="flex items-start gap-3">
        <Clock3 className="mt-1 h-5 w-5 text-[var(--accent-strong)]" />
        <div className="space-y-1">
          <p className="font-medium text-[var(--text-strong)]">
            Async works better when it feels intentional.
          </p>
          <p className="text-sm leading-6 text-[var(--text-soft)]">
            Notification window is set for {profile.notificationWindow.startHour}:00-
            {profile.notificationWindow.endHour}:00. Tweak it anytime in settings.
          </p>
        </div>
      </Panel>
    </div>
  );
}

function StatChip({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Sparkles;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)]/75 px-4 py-3">
      <div className="flex items-center gap-2 text-[var(--text-soft)]">
        <Icon className="h-4 w-4" />
        <span className="text-xs font-medium uppercase tracking-[0.24em]">{label}</span>
      </div>
      <p className="mt-2 text-lg font-semibold tracking-tight text-[var(--text-strong)]">
        {value}
      </p>
    </div>
  );
}
