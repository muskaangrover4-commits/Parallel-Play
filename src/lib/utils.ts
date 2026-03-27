import { clsx, type ClassValue } from "clsx";
import { format, parseISO } from "date-fns";
import { twMerge } from "tailwind-merge";

import type { PersonaId } from "@/lib/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function otherPersona(personaId: PersonaId): PersonaId {
  return personaId === "self" ? "partner" : "self";
}

export function hashString(value: string) {
  let hash = 2166136261;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return hash >>> 0;
}

export function seededScore(seed: string, id: string) {
  return hashString(`${seed}:${id}`) / 4294967295;
}

export function titleCase(value: string) {
  return value
    .split(" ")
    .map((segment) =>
      segment.length ? segment[0].toUpperCase() + segment.slice(1) : segment,
    )
    .join(" ");
}

export function formatDayKey(dayKey: string) {
  return format(parseISO(`${dayKey}T00:00:00.000Z`), "MMM d");
}

export function formatTimeInZone(timeZone: string, date = new Date()) {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  }).format(date);
}

export function formatZoneLabel(timeZone: string) {
  const parts = timeZone.split("/");

  return parts[parts.length - 1]?.replaceAll("_", " ") ?? timeZone;
}

export function cleanWords(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 3);
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
}
