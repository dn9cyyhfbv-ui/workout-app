import { json, refuseCrossSite, requireOwner } from "@/lib/auth";
import { isMuscleId } from "@/lib/muscles";
import { addCustomExercise, allExercises } from "@/lib/store";
import type { Equipment, MuscleId } from "@/lib/types";

const EQUIPMENT: Equipment[] = ["barbell", "dumbbell", "cable", "machine", "bodyweight", "ez_bar", "smith"];

export async function GET(request: Request) {
  const auth = await requireOwner(request);
  if (auth instanceof Response) return auth;
  return json(await allExercises(auth.owner));
}

export async function POST(request: Request) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  const auth = await requireOwner(request);
  if (auth instanceof Response) return auth;
  const body = (await request.json()) as {
    name?: string;
    muscle?: string;
    equipment?: string;
    cues?: string;
  };
  if (!body.muscle || !isMuscleId(body.muscle)) return json({ error: "Pick a muscle." }, 400);
  if (!body.equipment || !EQUIPMENT.includes(body.equipment as Equipment)) {
    return json({ error: "Pick equipment." }, 400);
  }
  try {
    const exercise = await addCustomExercise(auth.owner, {
      name: body.name ?? "",
      muscle: body.muscle as MuscleId,
      equipment: body.equipment as Equipment,
      cues: body.cues ?? "",
    });
    return json(exercise);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not save the exercise." }, 400);
  }
}
