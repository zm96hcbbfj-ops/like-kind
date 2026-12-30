import { AnalyzeClient } from "@/components/AnalyzeClient";

type Props = {
  searchParams: Promise<{ client?: string; candidate?: string }>;
};

export default async function AnalyzePage({ searchParams }: Props) {
  const params = await searchParams;
  return (
    <AnalyzeClient
      initialClientId={params.client}
      initialCandidateKey={params.candidate}
    />
  );
}
