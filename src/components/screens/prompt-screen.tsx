"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Camera,
  Mic,
  PauseCircle,
  RotateCcw,
  Send,
  Type,
  Waves,
} from "lucide-react";

import { ResponsePreview } from "@/components/media-preview";
import { useParallelPlay } from "@/components/providers/app-provider";
import { Button, Kicker, Panel, Pill, ScreenLoader } from "@/components/ui/primitives";
import { getPromptStatus } from "@/lib/engine";
import type { PromptResponse, ResponseType } from "@/lib/types";
import { otherPersona } from "@/lib/utils";

const RESPONSE_OPTIONS: {
  id: ResponseType;
  label: string;
  icon: typeof Type;
}[] = [
  { id: "text", label: "Text", icon: Type },
  { id: "photo", label: "Photo", icon: Camera },
  { id: "voice", label: "Voice", icon: Mic },
];

export function PromptScreen({ instanceId }: { instanceId: string }) {
  const router = useRouter();
  const {
    hydrated,
    canSwitchPersona,
    profile,
    state,
    getPromptByInstance,
    getResponses,
    submitResponse,
  } = useParallelPlay();

  useEffect(() => {
    if (hydrated && !profile) {
      router.replace("/onboarding");
    }
  }, [hydrated, profile, router]);

  if (!hydrated || !profile) {
    return <ScreenLoader label="Pulling up your prompt..." />;
  }

  const prompt = getPromptByInstance(state, instanceId);
  if (!prompt) {
    return <ScreenLoader label="This prompt disappeared into the void..." />;
  }

  const activePersonaId = profile.activePersonaId;
  const responses = getResponses(instanceId);
  const existingResponse = (responses?.[activePersonaId] ?? null) as PromptResponse | null;
  const otherResponse = (responses?.[
    otherPersona(activePersonaId)
  ] ?? null) as PromptResponse | null;
  const status = getPromptStatus(state, instanceId, activePersonaId);

  return (
    <div className="space-y-4">
      <Link href="/home" className="inline-flex">
        <Button variant="ghost" className="gap-2 px-0">
          <ArrowLeft className="h-4 w-4" />
          Back home
        </Button>
      </Link>

      <Panel className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Pill>{prompt.category}</Pill>
          <Pill>Suggested: {prompt.suggestedResponseType}</Pill>
          <Pill>{status === "waiting" ? "waiting on your person..." : "open now"}</Pill>
        </div>
        <div className="space-y-2">
          <Kicker>Prompt detail</Kicker>
          <h1 className="text-3xl font-semibold leading-tight tracking-tight text-[var(--text-strong)]">
            {prompt.text}
          </h1>
          <p className="text-sm leading-6 text-[var(--text-soft)]">{prompt.textGuidance}</p>
        </div>
      </Panel>

      {existingResponse ? (
        <Panel className="space-y-4">
          <div>
            <Kicker>Your answer</Kicker>
            <h2 className="text-xl font-semibold text-[var(--text-strong)]">
              You answered. Love that for you.
            </h2>
          </div>
          <ResponsePreview response={existingResponse} />
          {otherResponse ? (
            <div className="space-y-3 rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface-soft)]/65 p-4">
              <p className="font-medium text-[var(--text-strong)]">Reveal unlocked.</p>
              <p className="text-sm leading-6 text-[var(--text-soft)]">
                Your person answered too. This one is ready.
              </p>
              <Link href={`/reveal/${instanceId}`}>
                <Button className="w-full">Open reveal</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-2 rounded-[22px] border border-dashed border-[var(--border-strong)] bg-[var(--surface-soft)]/65 p-4">
              <p className="font-medium text-[var(--text-strong)]">
                Waiting on your person...
              </p>
              <p className="text-sm leading-6 text-[var(--text-soft)]">
                {canSwitchPersona
                  ? "Locked until both of you overshare. Switch personas if you want to complete the loop yourself for the demo."
                  : "Locked until both of you overshare. Your person will unlock this from their side once they answer."}
              </p>
            </div>
          )}
        </Panel>
      ) : null}

      <PromptComposer
        key={`${instanceId}:${existingResponse?.createdAt ?? "new"}`}
        instanceId={instanceId}
        promptSuggestedType={prompt.suggestedResponseType}
        promptTextGuidance={prompt.textGuidance}
        otherResponse={otherResponse}
        existingResponse={existingResponse}
        onSubmit={submitResponse}
      />
    </div>
  );
}

function PromptComposer({
  instanceId,
  promptSuggestedType,
  promptTextGuidance,
  otherResponse,
  existingResponse,
  onSubmit,
}: {
  instanceId: string;
  promptSuggestedType: ResponseType;
  promptTextGuidance?: string;
  otherResponse: PromptResponse | null;
  existingResponse: PromptResponse | null;
  onSubmit: ReturnType<typeof useParallelPlay>["submitResponse"];
}) {
  const router = useRouter();
  const [mode, setMode] = useState<ResponseType>(
    existingResponse?.responseType ?? promptSuggestedType,
  );
  const [textValue, setTextValue] = useState(existingResponse?.text ?? "");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const previewUrl = useObjectUrl(selectedFile);
  const audioPreviewUrl = useObjectUrl(audioBlob);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const characterCount = textValue.trim().length;
  const canSubmit =
    (mode === "text" && characterCount > 0) ||
    (mode === "photo" && Boolean(selectedFile)) ||
    (mode === "voice" && Boolean(audioBlob));

  const modeMeta = useMemo(
    () => RESPONSE_OPTIONS.find((option) => option.id === mode) ?? RESPONSE_OPTIONS[0],
    [mode],
  );

  async function startRecording() {
    if (typeof navigator === "undefined" || !navigator.mediaDevices) {
      setVoiceError("Your browser is being difficult about voice notes right now.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      streamRef.current = stream;
      mediaRecorderRef.current = recorder;
      setVoiceError(null);
      setAudioBlob(null);
      setRecordingSeconds(0);

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        setAudioBlob(blob);
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
        }
      };

      recorder.start();
      setIsRecording(true);
      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((current) => current + 1);
      }, 1000);
    } catch {
      setVoiceError("Mic permissions said no. You can still answer with text or photo.");
    }
  }

  function stopRecording() {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
  }

  async function handleSubmit() {
    if (!canSubmit) {
      return;
    }

    setSubmitting(true);
    const otherAlreadyAnswered = Boolean(otherResponse);
    await onSubmit(instanceId, {
      responseType: mode,
      text: mode === "text" ? textValue : undefined,
      file: mode === "photo" ? selectedFile ?? undefined : undefined,
      audioBlob: mode === "voice" ? audioBlob ?? undefined : undefined,
      durationSec: mode === "voice" ? recordingSeconds : undefined,
    });
    setSubmitting(false);

    if (otherAlreadyAnswered) {
      router.replace(`/reveal/${instanceId}`);
    } else {
      router.refresh();
    }
  }

  return (
    <Panel className="space-y-4">
      <div className="flex rounded-full bg-[var(--surface-soft)] p-1">
        {RESPONSE_OPTIONS.map((option) => {
          const active = mode === option.id;
          const Icon = option.icon;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => setMode(option.id)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition ${
                active
                  ? "bg-[var(--surface)] text-[var(--text-strong)] shadow-[0_10px_24px_rgba(29,16,27,0.08)]"
                  : "text-[var(--text-soft)]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>

      <div className="space-y-3 rounded-[24px] border border-[var(--border-soft)] bg-[var(--surface-soft)]/55 p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="font-medium text-[var(--text-strong)]">{modeMeta.label} answer</p>
          <Pill>{promptSuggestedType === mode ? "Suggested" : "Alternative"}</Pill>
        </div>

        {mode === "text" ? (
          <>
            <textarea
              value={textValue}
              onChange={(event) => setTextValue(event.target.value)}
              placeholder="Short answer. Tiny ritual energy."
              className="min-h-36 w-full rounded-[20px] border border-[var(--border-soft)] bg-[var(--surface)] px-4 py-3 text-[15px] leading-7 text-[var(--text-strong)] outline-none transition focus:border-[var(--accent)]"
            />
            <div className="flex items-center justify-between text-sm text-[var(--text-soft)]">
              <span>{promptTextGuidance ?? "60-180 characters feels lovely. No pressure."}</span>
              <span>{characterCount}</span>
            </div>
          </>
        ) : null}

        {mode === "photo" ? (
          <div className="space-y-3">
            <label className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-[22px] border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-4 py-8 text-center">
              <Camera className="h-6 w-6 text-[var(--accent-strong)]" />
              <div className="space-y-1">
                <p className="font-medium text-[var(--text-strong)]">
                  Drop your evidence here.
                </p>
                <p className="text-sm text-[var(--text-soft)]">
                  JPG, PNG, or HEIC. One image is enough.
                </p>
              </div>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
              />
            </label>
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt="Selected upload preview"
                className="h-64 w-full rounded-[22px] object-cover"
              />
            ) : null}
          </div>
        ) : null}

        {mode === "voice" ? (
          <div className="space-y-3">
            <div className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="font-medium text-[var(--text-strong)]">Voice note</p>
                  <p className="text-sm text-[var(--text-soft)]">
                    {isRecording
                      ? "Recording... respectfully dramatic."
                      : audioBlob
                        ? "Recorded. It sounds cute."
                        : "Under 45 seconds is perfect."}
                  </p>
                </div>
                <div className="rounded-full bg-[var(--surface-soft)] px-3 py-1 text-sm text-[var(--text-soft)]">
                  {recordingSeconds}s
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {!isRecording ? (
                  <Button onClick={startRecording} className="gap-2">
                    <Waves className="h-4 w-4" />
                    {audioBlob ? "Record again" : "Start recording"}
                  </Button>
                ) : (
                  <Button onClick={stopRecording} variant="secondary" className="gap-2">
                    <PauseCircle className="h-4 w-4" />
                    Stop
                  </Button>
                )}
                {audioBlob ? (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setAudioBlob(null);
                      setRecordingSeconds(0);
                    }}
                    className="gap-2"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Reset clip
                  </Button>
                ) : null}
              </div>
            </div>
            {voiceError ? <p className="text-sm text-[#8c3756]">{voiceError}</p> : null}
            {audioPreviewUrl ? (
              <audio className="w-full" controls src={audioPreviewUrl} />
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="max-w-xs text-sm leading-6 text-[var(--text-soft)]">
          {otherResponse
            ? "They already answered. Submit yours and the reveal unlocks immediately."
            : "Once you send this, it stays hidden until they answer too."}
        </p>
        <Button
          onClick={handleSubmit}
          disabled={!canSubmit || submitting}
          className="gap-2"
        >
          {submitting ? "Sending..." : existingResponse ? "Replace answer" : "Submit"}
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </Panel>
  );
}

function useObjectUrl(fileOrBlob: Blob | null) {
  return useMemo(() => (fileOrBlob ? URL.createObjectURL(fileOrBlob) : null), [fileOrBlob]);
}
