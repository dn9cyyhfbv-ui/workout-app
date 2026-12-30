import { json, refuseCrossSite, requireOwner } from "@/lib/auth";
import { removeSet, updateSet } from "@/lib/store";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  const auth = await requireOwner(request);
  if (auth instanceof Response) return auth;
  const { id } = await context.params;
  const body = (await request.json()) as {
    weight?: number | null;
    reps?: number | null;
    rir?: number | null;
    completed?: boolean;
    dropWeight?: number | null;
    dropReps?: number | null;
    restPauseReps?: number | null;
  };
  try {
    return json(await updateSet(auth.owner, id, body));
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not save the set." }, 400);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  const auth = await requireOwner(request);
  if (auth instanceof Response) return auth;
  const { id } = await context.params;
  try {
    return json(await removeSet(auth.owner, id));
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not remove the set." }, 400);
  }
}
