import { json, refuseCrossSite, requireOwner } from "@/lib/auth";
import { startProgramSession, startQuickSession } from "@/lib/store";

export async function POST(request: Request) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  const auth = await requireOwner(request);
  if (auth instanceof Response) return auth;
  const body = (await request.json().catch(() => ({}))) as { exerciseIds?: string[] };
  try {
    const session = body.exerciseIds?.length
      ? await startQuickSession(auth.owner, body.exerciseIds.slice(0, 12))
      : await startProgramSession(auth.owner);
    return json(session);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not start the workout." }, 400);
  }
}
