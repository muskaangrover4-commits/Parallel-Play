"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  MoonStar,
  Sparkles,
  SunMedium,
} from "lucide-react";
import { motion } from "framer-motion";

import { useParallelPlay } from "@/components/providers/app-provider";
import { Button, Kicker, Panel, Pill } from "@/components/ui/primitives";
import { getTimezoneOptions } from "@/lib/timezones";
import type { PersonaId, PromptCategory, ThemeMode, VibePreference } from "@/lib/types";

const VIBE_OPTIONS: {
  id: VibePreference;
  title: string;
  description: string;
}[] = [
  {
    id: "mostly-goofy",
    title: "Mostly Goofy",
    description: "More dumb jokes, more chaos, still emotionally literate.",
  },
  {
    id: "balanced",
    title: "Balanced",
    description: "One visual, one unserious, one soft landing. The default sweet spot.",
  },
  {
    id: "mostly-deeper",
    title: "Mostly Deeper",
    description: "Still playful, just a little more tender and reflective.",
  },
];

const CUSTOM_PROMPT_CATEGORY_OPTIONS: PromptCategory[] = [
  "Show Me",
  "Side Quest",
  "Rate This",
  "Soft Hours",
  "Guess Me",
  "Couple Lore",
];

export function OnboardingScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { initializeDemo, mode, errorMessage, clearError } = useParallelPlay();
  const [step, setStep] = useState(0);
  const [pending, setPending] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>("light");
  const timezoneOptions = useMemo(() => getTimezoneOptions(), []);
  const [form, setForm] = useState({
    setupMode: "create" as "create" | "join",
    inviteCode: "",
    selfName: "",
    partnerName: "",
    selfTimezone: timezoneOptions[0] ?? "Asia/Kolkata",
    partnerTimezone: "America/New_York",
    vibe: "balanced" as VibePreference,
    customPrompts: [
      { text: "", category: "Show Me" as PromptCategory, createdBy: "self" as PersonaId },
      { text: "", category: "Side Quest" as PromptCategory, createdBy: "partner" as PersonaId },
      { text: "", category: "Soft Hours" as PromptCategory, createdBy: "self" as PersonaId },
    ],
  });

  useEffect(() => {
    const invite = searchParams.get("invite");
    if (!invite) {
      return;
    }

    setForm((current) => ({
      ...current,
      setupMode: "join",
      inviteCode: invite.toUpperCase(),
    }));
  }, [searchParams]);

  async function finishOnboarding() {
    setPending(true);
    clearError();

    try {
      await initializeDemo({
        mode: form.setupMode,
        inviteCode: form.inviteCode,
        selfName: form.selfName,
        partnerName: form.partnerName,
        selfTimezone: form.selfTimezone,
        partnerTimezone: form.partnerTimezone,
        vibe: form.vibe,
        theme,
        onboardingCustomPrompts: form.customPrompts.filter(
          (prompt) => prompt.text.trim().length > 0,
        ),
      });
      router.replace("/home");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden px-4 py-6 sm:px-6">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-[-5rem] top-[-5rem] h-56 w-56 rounded-full bg-[radial-gradient(circle,var(--accent-soft)_0%,transparent_72%)] opacity-70 blur-3xl" />
        <div className="absolute bottom-[-4rem] right-[-2rem] h-72 w-72 rounded-full bg-[radial-gradient(circle,var(--accent)_0%,transparent_75%)] opacity-60 blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-md flex-col justify-between"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Pill>Parallel Play</Pill>
            <div className="flex rounded-full border border-[var(--border-soft)] bg-[var(--surface)]/80 p-1 shadow-[var(--shadow-soft)]">
              <button
                type="button"
                onClick={() => setTheme("light")}
                className={`rounded-full p-2 ${
                  theme === "light"
                    ? "bg-[var(--surface-soft)] text-[var(--text-strong)]"
                    : "text-[var(--text-soft)]"
                }`}
              >
                <SunMedium className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setTheme("dark")}
                className={`rounded-full p-2 ${
                  theme === "dark"
                    ? "bg-[var(--surface-soft)] text-[var(--text-strong)]"
                    : "text-[var(--text-soft)]"
                }`}
              >
                <MoonStar className="h-4 w-4" />
              </button>
            </div>
          </div>

          <Panel className="overflow-hidden p-0">
            <div className="border-b border-[var(--border-soft)] px-5 py-4">
              <Kicker>Set up your private little corner</Kicker>
            </div>

            {step === 0 ? (
              <div className="space-y-6 px-5 py-6">
                <div className="space-y-3">
                  <h1 className="max-w-sm text-4xl font-semibold leading-[1.02] tracking-tight text-[var(--text-strong)]">
                    Tiny rituals, dumb jokes, and deeper connection.
                  </h1>
                  <p className="max-w-sm text-[15px] leading-7 text-[var(--text-soft)]">
                    For couples whose days don’t overlap but still want something a
                    little more intimate than another exhausted text thread.
                  </p>
                </div>
                <div className="grid gap-3">
                  <FeatureLine
                    label="3 daily prompts"
                    detail="One visual, one chaotic, one soft landing."
                  />
                  <FeatureLine
                    label="Delayed reveals"
                    detail="Locked until both of you answer."
                  />
                  <FeatureLine
                    label="Async by design"
                    detail="Built for different cities and time zones."
                  />
                  {mode === "live" ? (
                    <FeatureLine
                      label="Actually shared"
                      detail="Invite your person and use the same ritual from two devices in real time."
                    />
                  ) : null}
                </div>
              </div>
            ) : null}

            {step === 1 ? (
              <div className="space-y-4 px-5 py-6">
                <div className="space-y-1">
                  <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-strong)]">
                    {mode === "live"
                      ? "Create or join the little universe."
                      : "Who’s in this little universe?"}
                  </h2>
                  <p className="text-sm text-[var(--text-soft)]">
                    {mode === "live"
                      ? "Live mode uses a private invite code so two phones can share the same prompts, answers, and reveals."
                      : "Keep it simple. We just need enough to make it feel personal."}
                  </p>
                </div>

                {mode === "live" ? (
                  <div className="flex rounded-full bg-[var(--surface-soft)] p-1">
                    {[
                      { id: "create", label: "Create a couple" },
                      { id: "join", label: "Join with code" },
                    ].map((option) => {
                      const active = form.setupMode === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() =>
                            setForm((current) => ({
                              ...current,
                              setupMode: option.id as "create" | "join",
                            }))
                          }
                          className={`flex-1 rounded-full px-4 py-2 text-sm font-medium transition ${
                            active
                              ? "bg-[var(--surface)] text-[var(--text-strong)] shadow-[0_10px_24px_rgba(29,16,27,0.08)]"
                              : "text-[var(--text-soft)]"
                          }`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                {mode === "live" && form.setupMode === "join" ? (
                  <Field label="Invite code">
                    <input
                      value={form.inviteCode}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          inviteCode: event.target.value.toUpperCase(),
                        }))
                      }
                      className="w-full rounded-[20px] border border-[var(--border-soft)] bg-[var(--surface-soft)] px-4 py-3 text-[15px] uppercase tracking-[0.18em] text-[var(--text-strong)] outline-none transition focus:border-[var(--accent)]"
                      placeholder="ABC-123"
                    />
                  </Field>
                ) : null}

                <Field label="Your name">
                  <input
                    value={form.selfName}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, selfName: event.target.value }))
                    }
                    className="w-full rounded-[20px] border border-[var(--border-soft)] bg-[var(--surface-soft)] px-4 py-3 text-[15px] text-[var(--text-strong)] outline-none transition focus:border-[var(--accent)]"
                    placeholder="Muskaan"
                  />
                </Field>

                {form.setupMode === "create" ? (
                  <Field label="Your person">
                    <input
                      value={form.partnerName}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, partnerName: event.target.value }))
                      }
                      className="w-full rounded-[20px] border border-[var(--border-soft)] bg-[var(--surface-soft)] px-4 py-3 text-[15px] text-[var(--text-strong)] outline-none transition focus:border-[var(--accent)]"
                      placeholder="Ari"
                    />
                  </Field>
                ) : null}

                <Field label="Your timezone">
                  <select
                    value={form.selfTimezone}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        selfTimezone: event.target.value,
                      }))
                    }
                    className="w-full rounded-[20px] border border-[var(--border-soft)] bg-[var(--surface-soft)] px-4 py-3 text-[15px] text-[var(--text-strong)] outline-none transition focus:border-[var(--accent)]"
                  >
                    {timezoneOptions.map((zone) => (
                      <option key={zone} value={zone}>
                        {zone}
                      </option>
                    ))}
                  </select>
                </Field>

                {form.setupMode === "create" ? (
                  <Field label="Their timezone">
                    <select
                      value={form.partnerTimezone}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          partnerTimezone: event.target.value,
                        }))
                      }
                      className="w-full rounded-[20px] border border-[var(--border-soft)] bg-[var(--surface-soft)] px-4 py-3 text-[15px] text-[var(--text-strong)] outline-none transition focus:border-[var(--accent)]"
                    >
                      {timezoneOptions.map((zone) => (
                        <option key={zone} value={zone}>
                          {zone}
                        </option>
                      ))}
                    </select>
                  </Field>
                ) : null}

                {errorMessage ? (
                  <div className="flex items-start gap-3 rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface-soft)]/70 px-4 py-3 text-sm text-[var(--text-soft)]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-strong)]" />
                    <p>{errorMessage}</p>
                  </div>
                ) : null}
              </div>
            ) : null}

            {step === 2 ? (
              <div className="space-y-4 px-5 py-6">
                <div className="space-y-1">
                  <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-strong)]">
                    Seed the first two weeks.
                  </h2>
                  <p className="text-sm text-[var(--text-soft)]">
                    Optional, but cute. Add a few custom prompts now and they can start showing up from tomorrow.
                  </p>
                </div>
                <div className="grid gap-3">
                  {form.customPrompts.map((prompt, index) => (
                    <div
                      key={index}
                      className="rounded-[24px] border border-[var(--border-soft)] bg-[var(--surface)]/70 p-4"
                    >
                      <div className="grid gap-3">
                        <div className="grid gap-2 sm:grid-cols-2">
                          <Field label="Category">
                            <select
                              value={prompt.category}
                              onChange={(event) =>
                                setForm((current) => ({
                                  ...current,
                                  customPrompts: current.customPrompts.map((item, itemIndex) =>
                                    itemIndex === index
                                      ? {
                                          ...item,
                                          category: event.target.value as PromptCategory,
                                        }
                                      : item,
                                  ),
                                }))
                              }
                              className="w-full rounded-[18px] border border-[var(--border-soft)] bg-[var(--surface-soft)] px-4 py-3 text-[15px] text-[var(--text-strong)] outline-none"
                            >
                              {CUSTOM_PROMPT_CATEGORY_OPTIONS.map((category) => (
                                <option key={category} value={category}>
                                  {category}
                                </option>
                              ))}
                            </select>
                          </Field>
                          <Field label="From">
                            <select
                              value={prompt.createdBy}
                              onChange={(event) =>
                                setForm((current) => ({
                                  ...current,
                                  customPrompts: current.customPrompts.map((item, itemIndex) =>
                                    itemIndex === index
                                      ? {
                                          ...item,
                                          createdBy: event.target.value as PersonaId,
                                        }
                                      : item,
                                  ),
                                }))
                              }
                              className="w-full rounded-[18px] border border-[var(--border-soft)] bg-[var(--surface-soft)] px-4 py-3 text-[15px] text-[var(--text-strong)] outline-none"
                            >
                              <option value="self">{form.selfName || "You"}</option>
                              <option value="partner">{form.partnerName || "Your person"}</option>
                            </select>
                          </Field>
                        </div>
                        <Field label={`Custom prompt ${index + 1}`}>
                          <textarea
                            value={prompt.text}
                            onChange={(event) =>
                              setForm((current) => ({
                                ...current,
                                customPrompts: current.customPrompts.map((item, itemIndex) =>
                                  itemIndex === index
                                    ? {
                                        ...item,
                                        text: event.target.value,
                                      }
                                    : item,
                                ),
                              }))
                            }
                            placeholder="Ask something only the two of you would write."
                            className="min-h-24 w-full rounded-[18px] border border-[var(--border-soft)] bg-[var(--surface-soft)] px-4 py-3 text-[15px] text-[var(--text-strong)] outline-none"
                          />
                        </Field>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="space-y-4 px-5 py-6">
                <div className="space-y-1">
                  <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-strong)]">
                    Pick the vibe mix.
                  </h2>
                  <p className="text-sm text-[var(--text-soft)]">
                    You can always tweak it later if your little ritual gets softer or stranger.
                  </p>
                </div>
                <div className="grid gap-3">
                  {VIBE_OPTIONS.map((option) => {
                    const selected = form.vibe === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() =>
                          setForm((current) => ({ ...current, vibe: option.id }))
                        }
                        className={`rounded-[24px] border px-4 py-4 text-left transition ${
                          selected
                            ? "border-[var(--accent)] bg-[var(--surface-soft)] shadow-[var(--shadow-soft)]"
                            : "border-[var(--border-soft)] bg-[var(--surface)]/70"
                        }`}
                      >
                        <p className="font-semibold text-[var(--text-strong)]">
                          {option.title}
                        </p>
                        <p className="mt-1 text-sm leading-6 text-[var(--text-soft)]">
                          {option.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <div className="flex items-center justify-between gap-3 border-t border-[var(--border-soft)] px-5 py-4">
              <div className="flex gap-2">
                {[0, 1, 2, 3].map((index) => (
                  <span
                    key={index}
                    className={`h-2.5 w-2.5 rounded-full ${
                      step === index
                        ? "bg-[var(--accent-strong)]"
                        : "bg-[var(--surface-strong)]"
                    }`}
                  />
                ))}
              </div>
              <div className="flex gap-2">
                {step > 0 ? (
                  <Button variant="ghost" onClick={() => setStep((current) => current - 1)}>
                    Back
                  </Button>
                ) : null}
                {step < 3 ? (
                  <Button
                    onClick={() => setStep((current) => current + 1)}
                    className="gap-2"
                  >
                    Next
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    onClick={finishOnboarding}
                    disabled={pending}
                    className="gap-2"
                  >
                    {pending
                      ? mode === "live"
                        ? "Connecting your private little universe..."
                        : "Making your private little universe..."
                      : form.setupMode === "join"
                        ? "Join our ritual"
                        : "Create our ritual"}
                    <Sparkles className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          </Panel>
        </div>

        <p className="mt-6 px-2 text-center text-sm leading-6 text-[var(--text-soft)]">
          {mode === "live"
            ? "Private couple MVP with real-time sync when Supabase is connected. No public posting. No pressure."
            : "Private, local, and mock-auth for MVP. No public posting. No pressure."}
        </p>
      </motion.div>
    </div>
  );
}

function FeatureLine({ label, detail }: { label: string; detail: string }) {
  return (
    <div className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface-soft)]/70 px-4 py-3">
      <p className="font-medium text-[var(--text-strong)]">{label}</p>
      <p className="mt-1 text-sm leading-6 text-[var(--text-soft)]">{detail}</p>
    </div>
  );
}

function Field({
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
