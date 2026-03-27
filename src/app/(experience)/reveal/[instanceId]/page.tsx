import { RevealScreen } from "@/components/screens/reveal-screen";

export default async function RevealPage({
  params,
}: {
  params: Promise<{ instanceId: string }>;
}) {
  const { instanceId } = await params;

  return <RevealScreen instanceId={instanceId} />;
}
