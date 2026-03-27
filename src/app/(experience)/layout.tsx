import { AppShell } from "@/components/app-shell";

export default function ExperienceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell>{children}</AppShell>;
}
