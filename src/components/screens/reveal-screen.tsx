"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Laugh, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

import { ResponsePreview } from "@/components/media-preview";
import { useParallelPlay } from "@/components/providers/app-provider";
import { Button, Kicker, Panel, Pill, ScreenLoader } from "@/components/ui/primitives";

const REACTIONS = ["🥹", "😭", "💌", "🤨", "🔥"];

export function RevealScreen({ instanceId }: { instanceId: string }) {
  const router = useRouter();
  const {
    canSwitchPersona,
    hydrated,
    profile,
    state,
    getPromptByInstance,
    getResponses,
    setReaction,
  } = useParallelPlay();

  const prompt = getPromptByInstance(state, instanceId);
  const responses = getResponses(instanceId);
  const selfResponse = responses?.self ?? null;
  const partnerResponse = responses?.partner ?? null;
  const instance = state.promptInstances[instanceId];

  useEffect(() => {
    if (hydrated && !profile) {
      router.replace("/onboarding");
    }
  }, [hydrated, profile, router]);

  if (!hydrated || !profile || !prompt || !instance) {
    return <ScreenLoader label="Unlocking the reveal..." />;
  }

  const revealReady = Boolean(selfResponse && partnerResponse);

  if (!revealReady) {
    return (
      <div className="space-y-4">
        <Link href={`/prompt/${instanceId}`} className="inline-flex">
          <Button variant="ghost" className="gap-2 px-0">
            <ArrowLeft className="h-4 w-4" />
            Back to prompt
          </Button>
        </Link>
        <Panel className="space-y-4">
          <Pill>Still locked</Pill>
          <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-strong)]">
            Locked until both of you overshare.
          </h1>
          <p className="text-sm leading-7 text-[var(--text-soft)]">
            One answer is in. The other one still needs to happen before this reveal gets cute.
          </p>
        </Panel>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Link href="/home" className="inline-flex">
        <Button variant="ghost" className="gap-2 px-0">
          <ArrowLeft className="h-4 w-4" />
          Back home
        </Button>
      </Link>

      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-4"
      >
        <Panel className="space-y-4 overflow-hidden bg-[linear-gradient(145deg,var(--surface)_0%,color-mix(in_oklab,var(--accent-soft)_35%,var(--surface))_100%)]">
          <div className="flex flex-wrap items-center gap-2">
            <Pill>Reveal unlocked</Pill>
            <Pill>{prompt.category}</Pill>
            <Pill>{instance.verdictLabel ?? "same wavelength"}</Pill>
          </div>
          <div className="space-y-2">
            <Kicker>The fun part</Kicker>
            <h1 className="text-3xl font-semibold leading-tight tracking-tight text-[var(--text-strong)]">
              {prompt.text}
            </h1>
            <p className="text-sm leading-7 text-[var(--text-soft)]">
              Verdict: {instance.verdictLabel ?? "same wavelength"}. Respectfully, this one was kind of everything.
            </p>
          </div>
        </Panel>

        <div className="grid gap-3 md:grid-cols-2">
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
            <Panel className="space-y-3">
              <Pill>{profile.selfName}</Pill>
              <ResponsePreview response={selfResponse} />
            </Panel>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
          >
            <Panel className="space-y-3">
              <Pill>{profile.partnerName}</Pill>
              <ResponsePreview response={partnerResponse} />
            </Panel>
          </motion.div>
        </div>

        <Panel className="space-y-4">
          <div className="flex items-center gap-2">
            <Laugh className="h-4 w-4 text-[var(--accent-strong)]" />
            <h2 className="font-semibold text-[var(--text-strong)]">Quick reaction</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {REACTIONS.map((emoji) => {
              const active = instance.reactions[profile.activePersonaId] === emoji;
              return (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setReaction(instanceId, emoji)}
                  className={`rounded-full border px-4 py-2 text-xl transition ${
                    active
                      ? "border-[var(--accent)] bg-[var(--surface-soft)] shadow-[var(--shadow-soft)]"
                      : "border-[var(--border-soft)] bg-[var(--surface)]"
                  }`}
                >
                  {emoji}
                </button>
              );
            })}
          </div>
          <p className="text-sm leading-6 text-[var(--text-soft)]">
            {instance.reactions[profile.activePersonaId]
              ? `You reacted with ${instance.reactions[profile.activePersonaId]}. Very tasteful.`
              : "Give this reveal a little reaction. Tiny reward, big charm."}
          </p>
        </Panel>

        <Panel className="flex items-start gap-3">
          <Sparkles className="mt-1 h-5 w-5 text-[var(--accent-strong)]" />
          <div className="space-y-1">
            <p className="font-medium text-[var(--text-strong)]">
              Both answers are live now.
            </p>
            <p className="text-sm leading-6 text-[var(--text-soft)]">
              {canSwitchPersona
                ? "Go back home for the rest of today’s prompts, or switch personas if you want to react from the other side too."
                : "Go back home for the rest of today’s prompts, or wait for your person to react from their side too."}
            </p>
          </div>
        </Panel>
      </motion.section>
    </div>
  );
}
