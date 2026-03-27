import { PromptScreen } from "@/components/screens/prompt-screen";

export default async function PromptPage({
  params,
}: {
  params: Promise<{ instanceId: string }>;
}) {
  const { instanceId } = await params;

  return <PromptScreen instanceId={instanceId} />;
}
