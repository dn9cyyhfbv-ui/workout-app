import { json, refuseCrossSite, requireOwner } from "@/lib/auth";
import { swapExercise } from "@/lib/store";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  const auth = await requireOwner(request);
  if (auth instanceof Response) return auth;
  const { id } = await context.params;
  const body = (await request.json()) as { exerciseId?: string };
  if (!body.exerciseId) return json({ error: "Pick a replacement lift." }, 400);
  try {
    return json(await swapExercise(auth.owner, id, body.exerciseId));
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not swap the lift." }, 400);
  }
}
