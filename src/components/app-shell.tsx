"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HeartHandshake, Home, Layers2, Settings2 } from "lucide-react";
import { motion } from "framer-motion";

import { useParallelPlay } from "@/components/providers/app-provider";
import { Button, Pill } from "@/components/ui/primitives";
import { formatTimeInZone, formatZoneLabel } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/recap", label: "Recap", icon: Layers2 },
  { href: "/settings", label: "Settings", icon: Settings2 },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { profile, canSwitchPersona, liveSession, mode } = useParallelPlay();

  if (!profile) {
    return <>{children}</>;
  }

  const isFocusRoute =
    pathname?.startsWith("/prompt/") || pathname?.startsWith("/reveal/");

  return (
    <div className="min-h-screen pb-28">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute left-[-8rem] top-[-6rem] h-56 w-56 rounded-full bg-[radial-gradient(circle,var(--accent)_0%,transparent_70%)] opacity-40 blur-3xl" />
        <div className="absolute bottom-[-8rem] right-[-6rem] h-72 w-72 rounded-full bg-[radial-gradient(circle,var(--accent-soft)_0%,transparent_70%)] opacity-50 blur-3xl" />
      </div>

      <div className="relative mx-auto flex min-h-screen w-full max-w-3xl flex-col px-4 pb-8 pt-4 sm:px-6">
        <motion.header
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="sticky top-0 z-20 mb-4 rounded-[26px] border border-[var(--border-soft)] bg-[color:var(--surface)]/85 px-4 py-3 shadow-[var(--shadow-soft)] backdrop-blur-xl"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-[var(--text-soft)]">
                <HeartHandshake className="h-4 w-4" />
                <span className="text-xs font-semibold uppercase tracking-[0.28em]">
                  Parallel Play
                </span>
              </div>
              <div>
                <h1 className="text-lg font-semibold tracking-tight text-[var(--text-strong)]">
                  {isFocusRoute
                    ? "Tiny ritual in progress"
                    : "Private, slightly unhinged, very cute."}
                </h1>
                <p className="text-sm text-[var(--text-soft)]">
                  {profile.activePersonaId === "self"
                    ? `${profile.selfName}, it’s ${formatTimeInZone(profile.selfTimezone)} for you.`
                    : `${profile.partnerName}, it’s ${formatTimeInZone(profile.partnerTimezone)} for you.`}
                </p>
              </div>
            </div>
            <div className="hidden items-center gap-2 sm:flex">
              <Pill>{formatZoneLabel(profile.selfTimezone)}</Pill>
              <Pill>{formatZoneLabel(profile.partnerTimezone)}</Pill>
            </div>
          </div>
          {canSwitchPersona ? (
            <div className="mt-3 flex rounded-full bg-[var(--surface-soft)] p-1">
              <PersonaButton personaId="self" label={profile.selfName} />
              <PersonaButton personaId="partner" label={profile.partnerName} />
            </div>
          ) : (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Pill>Live sync: {liveSession.connectionLabel}</Pill>
              <Pill>
                {liveSession.partnerJoined ? "both people in" : "waiting for your person"}
              </Pill>
              {mode === "live" && liveSession.inviteCode ? (
                <Pill>{liveSession.inviteCode}</Pill>
              ) : null}
            </div>
          )}
        </motion.header>

        <main className="relative flex-1">{children}</main>

        <nav className="fixed inset-x-0 bottom-4 z-30 mx-auto flex w-[calc(100%-1.5rem)] max-w-3xl justify-center px-4 sm:px-6">
          <div className="flex w-full max-w-md items-center justify-between rounded-full border border-[var(--border-soft)] bg-[color:var(--surface)]/92 px-2 py-2 shadow-[0_20px_60px_rgba(30,16,30,0.14)] backdrop-blur-xl">
            {NAV_ITEMS.map(({ href, icon: Icon, label }) => {
              const active =
                pathname === href || (href !== "/home" && pathname?.startsWith(href));

              return (
                <Link key={href} href={href} className="flex-1">
                  <Button
                    type="button"
                    variant={active ? "primary" : "ghost"}
                    className="w-full gap-2 px-3 py-2 text-sm"
                  >
                    <Icon className="h-4 w-4" />
                    <span>{label}</span>
                  </Button>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}

function PersonaButton({
  personaId,
  label,
}: {
  personaId: "self" | "partner";
  label: string;
}) {
  const { profile, switchPersona } = useParallelPlay();
  const active = profile?.activePersonaId === personaId;

  return (
    <button
      type="button"
      onClick={() => switchPersona(personaId)}
      className={`flex-1 rounded-full px-4 py-2 text-sm font-medium transition ${
        active
          ? "bg-[var(--surface)] text-[var(--text-strong)] shadow-[0_12px_30px_rgba(32,14,29,0.1)]"
          : "text-[var(--text-soft)]"
      }`}
    >
      {label}
    </button>
  );
}
