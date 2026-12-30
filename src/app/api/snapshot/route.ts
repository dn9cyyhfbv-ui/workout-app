import { headers } from "next/headers";
import { getIdentity } from "../../../../cursor/identity";
import { json } from "@/lib/auth";
import { getSnapshot } from "@/lib/store";

export async function GET() {
  const identity = await getIdentity(await headers());
  if (!identity.verified) {
    return json({ error: "Sign in to open your training log." }, 401);
  }
  const owner = identity.stage === "preview" ? `${identity.sub}:preview` : identity.sub;
  const snapshot = await getSnapshot(owner, identity.name || "Lifter", identity.simulated);
  return json(snapshot);
}
