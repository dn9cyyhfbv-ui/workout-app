import { json, refuseCrossSite, requireOwner } from "@/lib/auth";
import { isMuscleId } from "@/lib/muscles";
import { getSnapshot, startMesocycle } from "@/lib/store";
import type { Experience, MuscleId } from "@/lib/types";

export async function POST(request: Request) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  const auth = await requireOwner(request);
  if (auth instanceof Response) return auth;
  const body = (await request.json()) as {
    templateId?: string;
    weeks?: number;
    experience?: Experience;
    priorityMuscles?: string[];
  };
  if (!body.templateId) return json({ error: "Pick a program." }, 400);
  const experience = body.experience ?? "intermediate";
  if (!["beginner", "intermediate", "advanced"].includes(experience)) {
    return json({ error: "Unknown experience level." }, 400);
  }
  const priorityMuscles = (body.priorityMuscles ?? []).filter(isMuscleId) as MuscleId[];
  try {
    await startMesocycle(auth.owner, {
      templateId: body.templateId,
      weeks: Number(body.weeks ?? 5),
      experience,
      priorityMuscles,
    });
    return json(await getSnapshot(auth.owner, auth.identity.name || "Lifter", auth.identity.simulated));
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not start the block." }, 400);
  }
}
