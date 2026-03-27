"use client";

import { useEffect, useMemo, useState } from "react";

import { getMediaRecord } from "@/lib/media-store";
import type { PromptResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

function useMediaObjectUrl(mediaId?: string) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let currentUrl: string | null = null;

    async function load() {
      if (!mediaId) {
        setUrl(null);
        return;
      }

      const record = await getMediaRecord(mediaId);
      if (!record || !active) {
        setUrl(null);
        return;
      }

      currentUrl = URL.createObjectURL(record.blob);
      setUrl(currentUrl);
    }

    void load();

    return () => {
      active = false;
      if (currentUrl) {
        URL.revokeObjectURL(currentUrl);
      }
    };
  }, [mediaId]);

  return url;
}

function useRemoteOrLocalMediaUrl(response: PromptResponse | null) {
  const localUrl = useMediaObjectUrl(response?.media?.publicUrl ? undefined : response?.media?.id);

  return response?.media?.publicUrl ?? localUrl;
}

export function ResponsePreview({
  response,
  title,
  className,
  compact = false,
}: {
  response: PromptResponse | null;
  title?: string;
  className?: string;
  compact?: boolean;
}) {
  const mediaUrl = useRemoteOrLocalMediaUrl(response);
  const hasMedia = Boolean(response?.media && mediaUrl);
  const text = response?.text?.trim();

  const label = useMemo(() => {
    if (!response) {
      return "No answer yet.";
    }

    switch (response.responseType) {
      case "photo":
        return response.media?.name ?? "Photo answer";
      case "voice":
        return response.media?.durationSec
          ? `${Math.max(1, Math.round(response.media.durationSec))} sec voice note`
          : "Voice note";
      default:
        return null;
    }
  }, [response]);

  return (
    <div
      className={cn(
        "rounded-[24px] border border-[var(--border-soft)] bg-[var(--surface-soft)]/75 p-4",
        compact ? "space-y-2.5" : "space-y-3",
        className,
      )}
    >
      {title ? (
        <p className="text-sm font-medium text-[var(--text-soft)]">{title}</p>
      ) : null}
      {!response ? (
        <p className="text-sm text-[var(--text-muted)]">Still hidden.</p>
      ) : null}
      {response?.responseType === "photo" && hasMedia && mediaUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={mediaUrl}
          alt={response.media?.name ?? "Uploaded photo"}
          className="h-48 w-full rounded-[20px] object-cover"
        />
      ) : null}
      {response?.responseType === "voice" && hasMedia && mediaUrl ? (
        <audio className="w-full" controls preload="metadata" src={mediaUrl} />
      ) : null}
      {text ? (
        <p
          className={cn(
            "whitespace-pre-wrap leading-7 text-[var(--text-strong)]",
            compact ? "text-sm" : "text-[15px]",
          )}
        >
          {text}
        </p>
      ) : null}
      {label && !text ? (
        <p className="text-sm text-[var(--text-soft)]">{label}</p>
      ) : null}
    </div>
  );
}
