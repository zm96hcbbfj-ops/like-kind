import { requireIdentity } from "../../cursor/identity";

export async function requireViewer(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  // Keep preview traffic out of production data when the platform sets stage.
  const stage = "stage" in identity ? String(identity.stage) : "production";
  const ownerKey = `${identity.sub}:${stage}`;
  return { identity, ownerKey, stage };
}

export const privateHeaders = {
  "cache-control": "private, no-store",
} as const;
