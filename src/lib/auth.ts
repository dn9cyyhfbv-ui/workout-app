import { requireIdentity, type VerifiedIdentity } from "../../cursor/identity";

export function refuseCrossSite(request: Request): Response | null {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  return null;
}

export async function requireOwner(
  request: Request,
): Promise<{ identity: VerifiedIdentity; owner: string } | Response> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  const owner = identity.stage === "preview" ? `${identity.sub}:preview` : identity.sub;
  return { identity, owner };
}

export function json(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
}
