import { NextResponse } from "next/server";
import { listAlerts, unreadAlertCount } from "@/lib/alerts";
import { requireViewer, privateHeaders } from "@/lib/auth";
import { ensureExampleDesk } from "@/lib/desk";

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  await ensureExampleDesk(viewer.ownerKey);
  const url = new URL(request.url);
  const alerts = await listAlerts(viewer.ownerKey, {
    unreadOnly: url.searchParams.get("unread") === "1",
    includeDismissed: url.searchParams.get("dismissed") === "1",
    savedOnly: url.searchParams.get("saved") === "1",
  });
  const unread = await unreadAlertCount(viewer.ownerKey);
  return NextResponse.json({ alerts, unread }, { headers: privateHeaders });
}
