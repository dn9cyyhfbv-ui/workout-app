import { isActivityId, isLiftDay } from "@/lib/activities";
import { json, refuseCrossSite, requireOwner } from "@/lib/auth";
import { addCustomExercise, getSnapshot, saveSplit } from "@/lib/store";

export async function POST(request: Request) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  const auth = await requireOwner(request);
  if (auth instanceof Response) return auth;
  const body = (await request.json()) as {
    dayType?: string;
    exerciseIds?: string[];
    customName?: string;
  };
  try {
    if (body.customName) {
      await addCustomExercise(auth.owner, body.customName);
    }
    if (body.dayType) {
      if (!isActivityId(body.dayType) || !isLiftDay(body.dayType)) {
        return json({ error: "Pick a lifting day." }, 400);
      }
      await saveSplit(auth.owner, body.dayType, body.exerciseIds ?? []);
    }
    return json(await getSnapshot(auth.owner, auth.identity.name || "Lifter", auth.identity.simulated));
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not save the split." }, 400);
  }
}
