"use client";

import type { ButtonHTMLAttributes, HTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export function Button({
  className,
  variant = "primary",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
}) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-full px-4 py-2.5 text-sm font-semibold transition duration-200 disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" &&
          "bg-[var(--accent-strong)] text-white shadow-[0_12px_30px_rgba(86,26,58,0.22)] hover:-translate-y-0.5 hover:shadow-[0_16px_36px_rgba(86,26,58,0.28)]",
        variant === "secondary" &&
          "bg-[var(--surface-strong)] text-[var(--text-strong)] ring-1 ring-[var(--border-strong)] hover:bg-[var(--surface-soft)]",
        variant === "ghost" &&
          "bg-transparent text-[var(--text-soft)] hover:bg-[var(--surface-soft)] hover:text-[var(--text-strong)]",
        variant === "danger" &&
          "bg-[#8c3756] text-white shadow-[0_12px_30px_rgba(140,55,86,0.28)] hover:bg-[#7a2f4b]",
        className,
      )}
      {...props}
    />
  );
}

export function Panel({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-[28px] border border-[var(--border-soft)] bg-[var(--surface)]/90 p-5 shadow-[var(--shadow-soft)] backdrop-blur-sm",
        className,
      )}
      {...props}
    />
  );
}

export function Kicker({
  className,
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn(
        "text-[11px] font-semibold uppercase tracking-[0.28em] text-[var(--text-muted)]",
        className,
      )}
      {...props}
    />
  );
}

export function Pill({
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-[var(--border-soft)] bg-[var(--surface-soft)] px-3 py-1 text-xs font-medium text-[var(--text-soft)]",
        className,
      )}
      {...props}
    />
  );
}

export function SectionHeading({
  title,
  detail,
}: {
  title: string;
  detail?: string;
}) {
  return (
    <div className="flex items-end justify-between gap-3">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold tracking-tight text-[var(--text-strong)]">
          {title}
        </h2>
        {detail ? (
          <p className="text-sm text-[var(--text-soft)]">{detail}</p>
        ) : null}
      </div>
    </div>
  );
}

export function ProgressBar({
  value,
  max,
  className,
}: {
  value: number;
  max: number;
  className?: string;
}) {
  const progress = max === 0 ? 0 : Math.max(0, Math.min(100, (value / max) * 100));

  return (
    <div
      className={cn(
        "h-2 overflow-hidden rounded-full bg-[var(--surface-soft)]",
        className,
      )}
    >
      <div
        className="h-full rounded-full bg-[linear-gradient(90deg,var(--accent)_0%,var(--accent-strong)_100%)] transition-all duration-500"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

export function ScreenLoader({ label }: { label: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-16">
      <Panel className="w-full max-w-sm space-y-4 p-6 text-center">
        <div className="mx-auto h-12 w-12 animate-pulse rounded-full bg-[radial-gradient(circle,var(--accent)_0%,transparent_70%)]" />
        <div className="space-y-1">
          <h1 className="text-xl font-semibold text-[var(--text-strong)]">
            Parallel Play
          </h1>
          <p className="text-sm text-[var(--text-soft)]">{label}</p>
        </div>
      </Panel>
    </div>
  );
}
