import { NextResponse } from "next/server";
import { listAlerts } from "@/lib/alerts";
import { resolveDeskOwner } from "@/lib/desk";
import { requireIngestSecret } from "@/lib/ingest-auth";

const headers = { "cache-control": "private, no-store" };

export async function GET(request: Request) {
  const denied = requireIngestSecret(request);
  if (denied) return denied;

  const ownerSub = await resolveDeskOwner();
  const url = new URL(request.url);
  const unreadOnly = url.searchParams.get("unread") !== "0";
  const alerts = await listAlerts(ownerSub, {
    unreadOnly,
    includeDismissed: false,
  });

  return NextResponse.json(
    {
      matches: alerts.map((alert) => ({
        id: alert.id,
        client_id: alert.client_id,
        client_name: alert.client_name,
        candidate_name: alert.candidate_name,
        city: alert.candidate_city,
        state: alert.candidate_state,
        asking_price: alert.asking_price,
        units: alert.units,
        cap_rate: alert.cap_rate,
        market_status: alert.market_status,
        source: alert.source,
        url: alert.url,
        score: alert.score,
        reasons: alert.reasons,
        warnings: alert.warnings,
        unread: alert.unread,
        saved: alert.saved,
        created_at: alert.created_at,
        is_example: alert.is_example,
      })),
    },
    { headers },
  );
}
