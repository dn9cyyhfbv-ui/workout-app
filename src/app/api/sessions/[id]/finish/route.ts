import { json, refuseCrossSite, requireOwner } from "@/lib/auth";
import { isMuscleId } from "@/lib/muscles";
import { finishSession, getSnapshot } from "@/lib/store";
import type { MuscleFeedback, MuscleId } from "@/lib/types";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  const auth = await requireOwner(request);
  if (auth instanceof Response) return auth;
  const { id } = await context.params;
  const body = (await request.json()) as { feedback?: MuscleFeedback[]; notes?: string };
  const feedback = (body.feedback ?? []).filter((entry) => isMuscleId(entry.muscle)).map((entry) => ({
    muscle: entry.muscle as MuscleId,
    pump: clampScore(entry.pump),
    soreness: clampScore(entry.soreness),
    workload: clampScore(entry.workload),
    jointPain: clampScore(entry.jointPain),
  }));
  try {
    await finishSession(auth.owner, id, feedback, body.notes ?? "");
    return json(await getSnapshot(auth.owner, auth.identity.name || "Lifter", auth.identity.simulated));
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not finish the workout." }, 400);
  }
}

function clampScore(value: number) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(3, Math.round(n)));
}
