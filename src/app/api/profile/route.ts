import { json, refuseCrossSite, requireOwner } from "@/lib/auth";
import { getSnapshot, updateProfile } from "@/lib/store";
import type { Experience, Units } from "@/lib/types";

export async function POST(request: Request) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  const auth = await requireOwner(request);
  if (auth instanceof Response) return auth;
  const body = (await request.json()) as { units?: Units; experience?: Experience };
  if (body.units && body.units !== "lb" && body.units !== "kg") {
    return json({ error: "Units must be lb or kg." }, 400);
  }
  if (body.experience && !["beginner", "intermediate", "advanced"].includes(body.experience)) {
    return json({ error: "Unknown experience level." }, 400);
  }
  await updateProfile(auth.owner, body);
  return json(await getSnapshot(auth.owner, auth.identity.name || "Lifter", auth.identity.simulated));
}
