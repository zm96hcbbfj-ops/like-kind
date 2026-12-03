import { ExchangeClient } from "@/components/ExchangeClient";

type Props = {
  searchParams: Promise<{ from?: string }>;
};

export default async function ExchangePage({ searchParams }: Props) {
  const params = await searchParams;
  return <ExchangeClient initialFromId={params.from} />;
}
